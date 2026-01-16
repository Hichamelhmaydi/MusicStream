import { Component, OnInit, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';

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
export class TrackDetailPageComponent implements OnInit {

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

  constructor() {
    this.editForm = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(50)]],
      artist: ['', Validators.required],
      genre: ['', Validators.required],
      description: ['', Validators.maxLength(200)]
    });
  }

  
  ngOnInit(): void {
    const trackId = this.route.snapshot.paramMap.get('id');

    if (!trackId) {
      this.error.set('Track ID non trouvé');
      this.isLoading.set(false);
      return;
    }

    this.trackService.loadTracks();

    effect(() => {
      const tracks = this.trackService.tracks();
      const foundTrack = tracks.find((t: Track) => t.id === trackId);

      if (foundTrack) {
        this.track.set(foundTrack);
        this.trackService.setCurrentTrack(foundTrack);
        this.loadRelatedTracks(foundTrack);
        this.isLoading.set(false);
      } else if (tracks.length > 0) {
        this.error.set('Musique non trouvée');
        this.isLoading.set(false);
      }
    });

    effect(() => {
      const current = this.trackService.currentTrack();
      if (current && this.track()?.id === current.id) {
        this.track.set(current);
      }
    });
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

  isCurrentTrackPlaying(): boolean {
    const track = this.track();
    const current = this.audioService.currentTrack();

    return !!(
      track &&
      current &&
      current.id === track.id &&
      this.audioService.playerState() === 'playing'
    );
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

  saveChanges(): void {
    const track = this.track();
    if (!track || this.editForm.invalid) return;

    this.isUpdating.set(true);

    this.trackService.updateTrack(track.id, this.editForm.value)
      .then(() => {
        this.notificationService.success('Modifications enregistrées');
        this.isEditing.set(false);
        this.editForm.reset();
      })
      .catch(() => {
        this.notificationService.error('Erreur lors de la mise à jour');
      })
      .finally(() => {
        this.isUpdating.set(false);
      });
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
