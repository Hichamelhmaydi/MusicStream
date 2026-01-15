import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-track-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './track-list.html',
  styleUrls: ['./track-list.css'],
})
export class TrackList {

  @Input({ required: true })
  tracks: any[] = [];

  @Output()
  play = new EventEmitter<any>();

  @Output()
  delete = new EventEmitter<string>();

  onPlay(track: any): void {
    this.play.emit(track);
  }

  onDelete(id: string): void {
    this.delete.emit(id);
  }
}
