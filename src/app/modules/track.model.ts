export interface Track {
  id: string;
  title: string;
  artist: string;
  description?: string;
  duration: number;
  genre: string;
  addedDate: Date;
  audioBlob: Blob;
  audioUrl?: string;
  coverImage?: Blob;
  coverUrl?: string;
  size: number;
  format: string;
}

export type PlayerState = 'playing' | 'paused' | 'buffering' | 'stopped';
export type TrackState = 'loading' | 'error' | 'success';

export interface TrackFilters {
  search: string;
  genre: string;
  artist: string;
}