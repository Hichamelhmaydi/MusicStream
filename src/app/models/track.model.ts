export interface Track {
  id: string;
  title: string;
  artist: string;
  description?: string;
  addedDate: Date;
  duration: number; 
  genre: string;
  audioUrl: string;
  coverUrl?: string;
  fileSize: number;
  format: 'mp3' | 'wav' | 'ogg';
}

export type PlayerState = 'playing' | 'paused' | 'buffering' | 'stopped';

export interface PlayerStatus {
  state: PlayerState;
  currentTime: number;
  volume: number;
  muted: boolean;
}