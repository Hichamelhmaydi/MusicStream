import { Injectable, inject } from '@angular/core';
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
    indexes: { 'genre': string, 'artist': string, 'addedDate': Date };
  };
}

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  private db!: IDBPDatabase<MusicDB>;
  private notificationService = inject(NotificationService);
  
  private readonly DB_NAME = 'MusicStreamDB';
  private readonly DB_VERSION = 1;
  private readonly STORE_NAME = 'tracks';

  constructor() {
    this.initDB();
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
      },
    });
  }

  async addTrack(track: Omit<Track, 'id' | 'audioUrl' | 'coverUrl'>): Promise<string> {
    try {
      const id = this.generateId();
      await this.db.add(this.STORE_NAME, {
        ...track,
        id
      });
      
      this.notificationService.success('Track ajouté avec succès');
      return id;
    } catch (error) {
      this.notificationService.error('Erreur lors de l\'ajout du track');
      throw error;
    }
  }

  async getTrack(id: string): Promise<Track | undefined> {
    try {
      const track = await this.db.get(this.STORE_NAME, id);
      if (track) {
        return {
          ...track,
          audioUrl: URL.createObjectURL(track.audioBlob),
          coverUrl: track.coverImage ? URL.createObjectURL(track.coverImage) : undefined
        };
      }
      return undefined;
    } catch (error) {
      this.notificationService.error('Erreur lors de la récupération du track');
      throw error;
    }
  }

  async getAllTracks(): Promise<Track[]> {
    try {
      const tracks = await this.db.getAll(this.STORE_NAME);
      return tracks.map(track => ({
        ...track,
        audioUrl: URL.createObjectURL(track.audioBlob),
        coverUrl: track.coverImage ? URL.createObjectURL(track.coverImage) : undefined
      }));
    } catch (error) {
      this.notificationService.error('Erreur lors de la récupération des tracks');
      return [];
    }
  }

  async updateTrack(id: string, updates: Partial<Track>): Promise<void> {
    try {
      const track = await this.db.get(this.STORE_NAME, id);
      if (track) {
        await this.db.put(this.STORE_NAME, {
          ...track,
          ...updates,
          id
        });
        this.notificationService.success('Track mis à jour avec succès');
      }
    } catch (error) {
      this.notificationService.error('Erreur lors de la mise à jour du track');
      throw error;
    }
  }

  async deleteTrack(id: string): Promise<void> {
    try {
      await this.db.delete(this.STORE_NAME, id);
      this.notificationService.success('Track supprimé avec succès');
    } catch (error) {
      this.notificationService.error('Erreur lors de la suppression du track');
      throw error;
    }
  }

  async searchTracks(query: string): Promise<Track[]> {
    const allTracks = await this.getAllTracks();
    return allTracks.filter(track =>
      track.title.toLowerCase().includes(query.toLowerCase()) ||
      track.artist.toLowerCase().includes(query.toLowerCase()) ||
      track.genre.toLowerCase().includes(query.toLowerCase())
    );
  }

  async filterByGenre(genre: string): Promise<Track[]> {
    if (!genre) return this.getAllTracks();
    const tracks = await this.db.getAllFromIndex(this.STORE_NAME, 'genre', genre);
    return tracks.map(track => ({
      ...track,
      audioUrl: URL.createObjectURL(track.audioBlob),
      coverUrl: track.coverImage ? URL.createObjectURL(track.coverImage) : undefined
    }));
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  async getGenres(): Promise<string[]> {
    const tracks = await this.getAllTracks();
    const genres = new Set(tracks.map(t => t.genre));
    return Array.from(genres);
  }

  async getArtists(): Promise<string[]> {
    const tracks = await this.getAllTracks();
    const artists = new Set(tracks.map(t => t.artist));
    return Array.from(artists);
  }
}