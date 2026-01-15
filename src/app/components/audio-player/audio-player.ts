import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AudioPlayerService } from '../../services/audio-player';
import { FormatDurationPipe } from '../../pipes/format-duration-pipe';

@Component({
  selector: 'ms-audio-player',
  standalone: true,
  imports: [CommonModule, FormsModule, FormatDurationPipe],
  templateUrl: './audio-player.html',
  styleUrls: ['./audio-player.scss']
})
export class AudioPlayerComponent {
  private audioService = inject(AudioPlayerService);
  
  currentTrack = this.audioService.currentTrack;
  playerState = this.audioService.playerState;
  currentTime = this.audioService.currentTime;
  duration = this.audioService.duration;
  volume = this.audioService.volume;
  isMuted = this.audioService.isMuted;
  
  showVolumeSlider = false;
  showPlaybackRateMenu = false;
  playbackRates = [0.5, 0.75, 1, 1.25, 1.5, 2];

  togglePlay(): void {
    if (this.playerState() === 'playing') {
      this.audioService.pause();
    } else {
      this.audioService.play();
    }
  }

  stop(): void {
    this.audioService.stop();
  }

  next(): void {
    this.audioService.next();
  }

  previous(): void {
    this.audioService.previous();
  }

  seek(event: Event): void {
    const input = event.target as HTMLInputElement;
    const time = parseFloat(input.value);
    this.audioService.seek(time);
  }

  changeVolume(event: Event): void {
    const input = event.target as HTMLInputElement;
    const volume = parseFloat(input.value);
    this.audioService.setVolume(volume);
  }

  toggleMute(): void {
    this.audioService.toggleMute();
  }

  setPlaybackRate(rate: number): void {
    this.audioService.setPlaybackRate(rate);
    this.showPlaybackRateMenu = false;
  }

  getProgressPercentage(): number {
    return this.audioService.getProgressPercentage();
  }
}