import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';

import { TrackService } from '../../../services/track';
import { AudioPlayerService } from '../../../services/audio-player';
import { NotificationService } from '../../../services/notification';
import { Track } from '../../../modules/track.model';
import { FormatDurationPipe } from '../../../pipes/format-duration-pipe';
import { FileSizePipe } from '../../../pipes/file-size-pipe';

@Component({
  selector: 'ms-track-detail-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    FormatDurationPipe,
    FileSizePipe
  ],
  templateUrl: './track-detail-page.html'
})
export class TrackDetailPageComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private trackService = inject(TrackService);
  public audioService = inject(AudioPlayerService);
  private notificationService = inject(NotificationService);
  
  track = signal<Track | null>(null);
  relatedTracks = signal<Track[]>([]);
  isLoading = signal(true);
  error = signal<string | null>(null);

  editForm: FormGroup;
  isEditing = signal(false);
  isUpdating = signal(false);

  genres = [
    'Pop', 'Rock', 'Rap', 'Jazz', 'Classique',
    'Electro', 'R&B', 'Country', 'Reggae', 'Metal'
  ];

  // Computed pour vérifier si le track actuel est en cours de lecture
  isCurrentTrackPlaying = computed(() => {
    const track = this.track();
    const current = this.audioService.currentTrack();
    return !!(
      track &&
      current &&
      current.id === track.id &&
      this.audioService.playerState() === 'playing'
    );
  });

  constructor() {
    this.editForm = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(50)]],
      artist: ['', Validators.required],
      genre: ['', Validators.required],
      description: ['', Validators.maxLength(200)]
    });
  }

  async ngOnInit(): Promise<void> {
    const trackId = this.route.snapshot.paramMap.get('id');

    if (!trackId) {
      this.error.set('Track ID non trouvé');
      this.isLoading.set(false);
      return;
    }

    // Charger les tracks
    await this.trackService.loadTracks();
    
    // Attendre un petit moment pour s'assurer que les tracks sont chargés
    setTimeout(() => {
      this.loadTrackData(trackId);
    }, 100);

    // Observer les changements de route pour recharger les données
    this.route.paramMap.pipe(
      takeUntil(this.destroy$)
    ).subscribe(params => {
      const newTrackId = params.get('id');
      if (newTrackId && newTrackId !== this.track()?.id) {
        this.loadTrackData(newTrackId);
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadTrackData(trackId: string): void {
    this.isLoading.set(true);
    this.error.set(null);

    const tracks = this.trackService.tracks();
    
    if (tracks.length === 0) {
      // Si pas de tracks, réessayer après un court délai
      setTimeout(() => {
        this.loadTrackData(trackId);
      }, 200);
      return;
    }

    const foundTrack = tracks.find((t: Track) => t.id === trackId);

    if (foundTrack) {
      this.track.set(foundTrack);
      this.trackService.setCurrentTrack(foundTrack);
      this.loadRelatedTracks(foundTrack);
      this.isLoading.set(false);
    } else {
      this.error.set('Musique non trouvée');
      this.isLoading.set(false);
    }
  }

  private loadRelatedTracks(currentTrack: Track): void {
    const tracks = this.trackService.tracks();

    const related = tracks
      .filter((t: Track) => t.id !== currentTrack.id)
      .filter(
        (t: Track) =>
          t.genre === currentTrack.genre ||
          t.artist === currentTrack.artist
      )
      .slice(0, 4);

    this.relatedTracks.set(related);
  }

  playTrack(): void {
    const track = this.track();
    if (track) {
      this.audioService.play(track);
    }
  }

  playRelatedTrack(track: Track): void {
    this.audioService.play(track);
    this.trackService.setCurrentTrack(track);
    this.router.navigate(['/track', track.id]);
  }

  getProgressPercentage(): number {
    const track = this.track();
    const current = this.audioService.currentTrack();

    if (!track || !current || current.id !== track.id) {
      return 0;
    }

    return this.audioService.getProgressPercentage();
  }

  deleteTrack(): void {
    const track = this.track();
    if (!track) return;

    if (confirm(`Êtes-vous sûr de vouloir supprimer "${track.title}" ?`)) {
      this.trackService.deleteTrack(track.id)
        .then(() => {
          this.notificationService.success('Musique supprimée avec succès');
          this.router.navigate(['/library']);
        })
        .catch(() => {
          this.notificationService.error('Erreur lors de la suppression');
        });
    }
  }

  startEditing(): void {
    const track = this.track();
    if (!track) return;

    this.editForm.patchValue({
      title: track.title,
      artist: track.artist,
      genre: track.genre,
      description: track.description || ''
    });

    this.isEditing.set(true);
  }

  cancelEditing(): void {
    this.isEditing.set(false);
    this.editForm.reset();
  }

  async saveChanges(): Promise<void> {
    const track = this.track();
    if (!track || this.editForm.invalid) return;

    this.isUpdating.set(true);

    try {
      await this.trackService.updateTrack(track.id, this.editForm.value);
      this.notificationService.success('Modifications enregistrées');
      this.isEditing.set(false);
      this.editForm.reset();
      
      // Recharger le track mis à jour
      await this.trackService.loadTracks();
      this.loadTrackData(track.id);
    } catch (error) {
      this.notificationService.error('Erreur lors de la mise à jour');
    } finally {
      this.isUpdating.set(false);
    }
  }

  getCoverImage(): string {
    return this.track()?.coverUrl || 'assets/default-cover.png';
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  get title() { return this.editForm.get('title'); }
  get artist() { return this.editForm.get('artist'); }
  get genre() { return this.editForm.get('genre'); }
  get description() { return this.editForm.get('description'); }
}