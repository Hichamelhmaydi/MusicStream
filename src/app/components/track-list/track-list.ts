import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Track } from '../../modules/track.model';
import { FormatDurationPipe } from '../../pipes/format-duration-pipe';
import { FileSizePipe } from '../../pipes/file-size-pipe';

@Component({
  selector: 'ms-track-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormatDurationPipe, FileSizePipe],
  templateUrl: './track-list.html'
})
export class TrackListComponent {
  @Input() tracks: Track[] = [];
  @Output() play = new EventEmitter<Track>();
  @Output() delete = new EventEmitter<string>();

  getCoverImage(track: Track): string {
    return track.coverUrl || 'assets/default-cover.png';
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('fr-FR');
  }

  onPlay(event: MouseEvent, track: Track): void {
    event.stopPropagation();
    this.play.emit(track);
  }

  onDelete(event: MouseEvent, id: string): void {
    event.stopPropagation();
    this.delete.emit(id);
  }
}