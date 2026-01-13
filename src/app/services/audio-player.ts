import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { Track, PlayerState } from '../modules/track.model';
import { TrackService } from './track';

@Injectable({
  providedIn: 'root'
})
export class AudioPlayerService {
  private trackService = inject(TrackService);
  
  private audioElement = new Audio();
  private playerStateSignal = signal<PlayerState>('stopped');
  private volumeSignal = signal(0.7);
  private currentTimeSignal = signal(0);
  private durationSignal = signal(0);
  private isMutedSignal = signal(false);
  private playbackRateSignal = signal(1);
  
  playerState = computed(() => this.playerStateSignal());
  volume = computed(() => this.volumeSignal());
  currentTime = computed(() => this.currentTimeSignal());
  duration = computed(() => this.durationSignal());
  isMuted = computed(() => this.isMutedSignal());
  playbackRate = computed(() => this.playbackRateSignal());
  
  currentTrack = this.trackService.currentTrack;

  constructor() {
    this.setupAudioListeners();
    this.setupEffects();
  }

  private setupAudioListeners(): void {
    this.audioElement.addEventListener('timeupdate', () => {
      this.currentTimeSignal.set(this.audioElement.currentTime);
    });

    this.audioElement.addEventListener('durationchange', () => {
      this.durationSignal.set(this.audioElement.duration);
    });

    this.audioElement.addEventListener('play', () => {
      this.playerStateSignal.set('playing');
    });

    this.audioElement.addEventListener('pause', () => {
      this.playerStateSignal.set('paused');
    });

    this.audioElement.addEventListener('waiting', () => {
      this.playerStateSignal.set('buffering');
    });

    this.audioElement.addEventListener('canplay', () => {
      if (this.playerStateSignal() === 'buffering') {
        this.playerStateSignal.set('playing');
      }
    });

    this.audioElement.addEventListener('ended', () => {
      this.playerStateSignal.set('stopped');
      this.next();
    });

    this.audioElement.addEventListener('error', (error) => {
      console.error('Audio error:', error);
      this.playerStateSignal.set('stopped');
    });
  }

  private setupEffects(): void {
    effect(() => {
      this.audioElement.volume = this.volumeSignal();
    });

    effect(() => {
      this.audioElement.playbackRate = this.playbackRateSignal();
    });

    effect(() => {
      this.audioElement.muted = this.isMutedSignal();
    });
  }

  play(track?: Track): void {
    if (track) {
      if (this.currentTrack()?.id === track.id && this.playerState() === 'paused') {
        this.audioElement.play();
        return;
      }
      
      this.trackService.setCurrentTrack(track);
      this.audioElement.src = track.audioUrl || '';
      this.audioElement.load();
      this.audioElement.play().catch(error => {
        console.error('Playback error:', error);
        this.playerStateSignal.set('stopped');
      });
    } else if (this.currentTrack()) {
      this.audioElement.play();
    }
  }

  pause(): void {
    this.audioElement.pause();
  }

  stop(): void {
    this.audioElement.pause();
    this.audioElement.currentTime = 0;
    this.playerStateSignal.set('stopped');
  }

  next(): void {
    const tracks = this.trackService.tracks();
    const currentIndex = tracks.findIndex(t => t.id === this.currentTrack()?.id);
    
    if (currentIndex !== -1 && currentIndex < tracks.length - 1) {
      const nextTrack = tracks[currentIndex + 1];
      this.play(nextTrack);
    } else if (tracks.length > 0) {
      this.play(tracks[0]);
    }
  }

  previous(): void {
    const tracks = this.trackService.tracks();
    const currentIndex = tracks.findIndex(t => t.id === this.currentTrack()?.id);
    
    if (currentIndex > 0) {
      const prevTrack = tracks[currentIndex - 1];
      this.play(prevTrack);
    } else if (tracks.length > 0) {
      this.play(tracks[tracks.length - 1]);
    }
  }

  seek(time: number): void {
    this.audioElement.currentTime = time;
    this.currentTimeSignal.set(time);
  }

  setVolume(volume: number): void {
    this.volumeSignal.set(Math.max(0, Math.min(1, volume)));
  }

  toggleMute(): void {
    this.isMutedSignal.update(value => !value);
  }

  setPlaybackRate(rate: number): void {
    this.playbackRateSignal.set(Math.max(0.5, Math.min(2, rate)));
  }

  getCurrentTimeFormatted(): string {
    return this.formatTime(this.currentTime());
  }

  getDurationFormatted(): string {
    return this.formatTime(this.duration());
  }

  getProgressPercentage(): number {
    if (this.duration() === 0) return 0;
    return (this.currentTime() / this.duration()) * 100;
  }

  private formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }
}