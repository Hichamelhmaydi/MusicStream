import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TrackService } from '../../../services/track';
import { AudioPlayerService } from '../../../services/audio-player';
import { TrackFormComponent } from '../../track-form/track-form';
import { TrackListComponent } from '../../track-list/track-list';
import { FilterTracksPipe } from '../../../pipes/filter-tracks-pipe';


@Component({
  selector: 'ms-library-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TrackFormComponent, TrackListComponent, FilterTracksPipe],
  templateUrl: './library-page.html'
})
export class LibraryPageComponent {
  private trackService = inject(TrackService);
  private audioService = inject(AudioPlayerService);
  
  tracks = this.trackService.filteredTracks;
  genres = this.trackService.genres;
  artists = this.trackService.artists;
  state = this.trackService.state;
  
  showAddForm = signal(false);
  searchTerm = signal('');
  selectedGenre = signal('');
  selectedArtist = signal('');
  sortBy = signal('addedDate');
  sortDirection = signal('desc');

  constructor() {
    this.trackService.setFilters({
      search: this.searchTerm(),
      genre: this.selectedGenre(),
      artist: this.selectedArtist()
    });
  }

  onSearchChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm.set(value);
    this.trackService.setFilters({ search: value });
  }

  onGenreChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.selectedGenre.set(value);
    this.trackService.setFilters({ genre: value });
  }

  onArtistChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.selectedArtist.set(value);
    this.trackService.setFilters({ artist: value });
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.selectedGenre.set('');
    this.selectedArtist.set('');
    this.trackService.clearFilters();
  }

  playTrack(track: any): void {
    this.audioService.play(track);
  }

  deleteTrack(id: string): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce track ?')) {
      this.trackService.deleteTrack(id);
    }
  }

  refreshTracks(): void {
    this.trackService.loadTracks();
  }

  getTrackCount(): number {
    return this.tracks().length;
  }

  getTotalDuration(): number {
    return this.tracks().reduce((total, track) => total + track.duration, 0);
  }

  formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  }
}