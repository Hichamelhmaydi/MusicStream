import { Injectable, inject, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Track } from '../modules/track.model';
import { NotificationService } from './notification';

interface MusicDB extends DBSchema {
  tracks: {
    key: string;
    value: {
      id: string;
      title: string;
      artist: string;
      description?: string;
      duration: number;
      genre: string;
      addedDate: Date;
      audioBlob: Blob;
      coverImage?: Blob;
      size: number;
      format: string;
    };
    indexes: { genre: string; artist: string; addedDate: Date };
  };
}

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  private db?: IDBPDatabase<MusicDB>;
  private isBrowser: boolean;

  private notificationService = inject(NotificationService);

  private readonly DB_NAME = 'MusicStreamDB';
  private readonly DB_VERSION = 1;
  private readonly STORE_NAME = 'tracks';

  constructor(@Inject(PLATFORM_ID) platformId: Object) {
    this.isBrowser = isPlatformBrowser(platformId);

    if (this.isBrowser) {
      this.initDB();
    }
  }

  private async initDB(): Promise<void> {
    this.db = await openDB<MusicDB>(this.DB_NAME, this.DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('tracks')) {
          const store = db.createObjectStore('tracks', { keyPath: 'id' });
          store.createIndex('genre', 'genre');
          store.createIndex('artist', 'artist');
          store.createIndex('addedDate', 'addedDate');
        }
      }
    });
  }



  

  async addTrack(track: Omit<Track, 'id' | 'audioUrl' | 'coverUrl'>): Promise<string> {
    if (!this.db) return '';

    const id = this.generateId();
    await this.db.add(this.STORE_NAME, { ...track, id });
    this.notificationService.success('Track ajouté avec succès');
    return id;
  }

  async getTrack(id: string): Promise<Track | undefined> {
    if (!this.db || !this.isBrowser) return undefined;

    const track = await this.db.get(this.STORE_NAME, id);
    if (!track) return undefined;

    return this.mapTrack(track);
  }

  async getAllTracks(): Promise<Track[]> {
    if (!this.db || !this.isBrowser) return [];

    const tracks = await this.db.getAll(this.STORE_NAME);
    return tracks.map(t => this.mapTrack(t));
  }

  async updateTrack(id: string, updates: Partial<Track>): Promise<void> {
    if (!this.db) return;

    const track = await this.db.get(this.STORE_NAME, id);
    if (!track) return;

    await this.db.put(this.STORE_NAME, { ...track, ...updates, id });
    this.notificationService.success('Track mis à jour avec succès');
  }

  async deleteTrack(id: string): Promise<void> {
    if (!this.db) return;

    await this.db.delete(this.STORE_NAME, id);
    this.notificationService.success('Track supprimé avec succès');
  }









  private mapTrack(track: any): Track {
    return {
      ...track,
      audioUrl: URL.createObjectURL(track.audioBlob),
      coverUrl: track.coverImage
        ? URL.createObjectURL(track.coverImage)
        : undefined
    };
  }

  async searchTracks(query: string): Promise<Track[]> {
    const tracks = await this.getAllTracks();
    return tracks.filter(t =>
      t.title.toLowerCase().includes(query.toLowerCase()) ||
      t.artist.toLowerCase().includes(query.toLowerCase()) ||
      t.genre.toLowerCase().includes(query.toLowerCase())
    );
  }

  async filterByGenre(genre: string): Promise<Track[]> {
    if (!this.db || !this.isBrowser) return [];
    if (!genre) return this.getAllTracks();

    const tracks = await this.db.getAllFromIndex(this.STORE_NAME, 'genre', genre);
    return tracks.map(t => this.mapTrack(t));
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  async getGenres(): Promise<string[]> {
    const tracks = await this.getAllTracks();
    return [...new Set(tracks.map(t => t.genre))];
  }

  async getArtists(): Promise<string[]> {
    const tracks = await this.getAllTracks();
    return [...new Set(tracks.map(t => t.artist))];
  }
}