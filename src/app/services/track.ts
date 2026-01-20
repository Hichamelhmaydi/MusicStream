import { Injectable, signal, computed, inject } from '@angular/core';
import { Track, TrackState, TrackFilters } from '../modules/track.model';
import { StorageService } from './storage';
import { NotificationService } from './notification';

@Injectable({
  providedIn: 'root'
})
export class TrackService {
  private storageService = inject(StorageService);
  private notificationService = inject(NotificationService);
  
  private tracksSignal = signal<Track[]>([]);
  private currentTrackSignal = signal<Track | null>(null);
  private stateSignal = signal<TrackState>('loading');
  private filtersSignal = signal<TrackFilters>({
    search: '',
    genre: '',
    artist: ''
  });

  tracks = computed(() => this.tracksSignal());
  currentTrack = computed(() => this.currentTrackSignal());
  state = computed(() => this.stateSignal());
  filteredTracks = computed(() => {
    const tracks = this.tracksSignal();
    const filters = this.filtersSignal();
    
    return tracks.filter(track => {
      const matchesSearch = !filters.search || 
        track.title.toLowerCase().includes(filters.search.toLowerCase()) ||
        track.artist.toLowerCase().includes(filters.search.toLowerCase());
      
      const matchesGenre = !filters.genre || track.genre === filters.genre;
      const matchesArtist = !filters.artist || track.artist === filters.artist;
      
      return matchesSearch && matchesGenre && matchesArtist;
    });
  });

  genres = computed(() => {
    const tracks = this.tracksSignal();
    const genres = new Set(tracks.map(t => t.genre));
    return Array.from(genres);
  });

  artists = computed(() => {
    const tracks = this.tracksSignal();
    const artists = new Set(tracks.map(t => t.artist));
    return Array.from(artists);
  });

  constructor() {
    this.loadTracks();
  }

  async loadTracks(): Promise<void> {
    this.stateSignal.set('loading');
    try {
      const tracks = await this.storageService.getAllTracks();
      this.tracksSignal.set(tracks);
      this.stateSignal.set('success');
    } catch (error) {
      this.stateSignal.set('error');
      this.notificationService.error('Erreur lors du chargement des tracks');
    }
  }

  setCurrentTrack(track: Track | null): void {
    this.currentTrackSignal.set(track);
  }

async addTrack(
  audioFile: File,
  metadata: Omit<
    Track,
    'id'
    | 'audioBlob'
    | 'coverImage'
    | 'size'
    | 'format'
    | 'audioUrl'
    | 'coverUrl'
    | 'addedDate'  
  >,
  coverFile?: File
): Promise<void> {
    try {
      this.validateAudioFile(audioFile);
      
      const duration = await this.calculateDuration(audioFile);
      
      const audioBlob = new Blob([await audioFile.arrayBuffer()], { type: audioFile.type });
      let coverImage: Blob | undefined;
      
      if (coverFile) {
        this.validateImageFile(coverFile);
        coverImage = new Blob([await coverFile.arrayBuffer()], { type: coverFile.type });
      }

      const trackData = {
        ...metadata,
        duration,
        audioBlob,
        coverImage,
        size: audioFile.size,
        format: audioFile.type,
        addedDate: new Date()
      };

      await this.storageService.addTrack(trackData);
      await this.loadTracks();
    } catch (error) {
      this.notificationService.error('Erreur lors de l\'ajout du track');
      throw error;
    }
  }

  async updateTrack(id: string, updates: Partial<Track>): Promise<void> {
    try {
      await this.storageService.updateTrack(id, updates);
      await this.loadTracks();
      
      const current = this.currentTrackSignal();
      if (current && current.id === id) {
        const updatedTrack = await this.storageService.getTrack(id);
        if (updatedTrack) {
          this.currentTrackSignal.set(updatedTrack);
        }
      }
    } catch (error) {
      throw error;
    }
  }

  async deleteTrack(id: string): Promise<void> {
    try {
      await this.storageService.deleteTrack(id);
      await this.loadTracks();
      
      const current = this.currentTrackSignal();
      if (current && current.id === id) {
        this.currentTrackSignal.set(null);
      }
    } catch (error) {
      throw error;
    }
  }

  setFilters(filters: Partial<TrackFilters>): void {
    this.filtersSignal.update(current => ({ ...current, ...filters }));
  }

  clearFilters(): void {
    this.filtersSignal.set({ search: '', genre: '', artist: '' });
  }

  private validateAudioFile(file: File): void {
    const validFormats = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp3'];
    const maxSize = 10 * 1024 * 1024; // 10MB
    
    if (!validFormats.includes(file.type)) {
      throw new Error('Format de fichier audio non supporté. Formats acceptés: MP3, WAV, OGG');
    }
    
    if (file.size > maxSize) {
      throw new Error(`Le fichier est trop volumineux. Taille maximale: ${maxSize / 1024 / 1024}MB`);
    }
  }

  private validateImageFile(file: File): void {
    const validFormats = ['image/jpeg', 'image/png', 'image/jpg'];
    
    if (!validFormats.includes(file.type)) {
      throw new Error('Format d\'image non supporté. Formats acceptés: JPEG, PNG');
    }
  }



private calculateDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    if (typeof Audio === 'undefined') {
      resolve(0); 
      return;
    }

    const audio = new Audio();
    audio.preload = 'metadata';
    
    audio.onloadedmetadata = () => {
      resolve(audio.duration);
      URL.revokeObjectURL(audio.src); 
    };
    
    audio.onerror = () => {
      resolve(0); 
      URL.revokeObjectURL(audio.src);
    };
    
    audio.src = URL.createObjectURL(file);
  });
}
}