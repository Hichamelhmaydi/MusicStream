import { Component, EventEmitter, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { TrackService } from '../../services/track';
import { NotificationService } from '../../services/notification';
import { FileSizePipe } from '../../pipes/file-size-pipe';

@Component({
  selector: 'ms-track-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule,FileSizePipe],
  templateUrl: './track-form.html'
})
export class TrackFormComponent {
  private fb = inject(FormBuilder);
  private trackService = inject(TrackService);
  private notificationService = inject(NotificationService);
  
  @Output() close = new EventEmitter<void>();

  trackForm: FormGroup;
  audioFile: File | null = null;
  coverFile: File | null = null;
  isLoading = false;
  audioPreview: string | null = null;
  duration: number = 0;

  genres = ['Pop', 'Rock', 'Rap', 'Jazz', 'Classique', 'Electro', 'R&B', 'Country', 'Reggae', 'Metal'];

  constructor() {
    this.trackForm = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(50)]],
      artist: ['', Validators.required],
      genre: ['', Validators.required],
      description: ['', Validators.maxLength(200)]
    });
  }

  onAudioFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.audioFile = input.files[0];
      
      const reader = new FileReader();
      reader.onload = () => {
        this.audioPreview = reader.result as string;
      };
      reader.readAsDataURL(this.audioFile);
      
      this.calculateDuration(this.audioFile);
      
      this.validateAudioFile(this.audioFile);
    }
  }

  onCoverFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.coverFile = input.files[0];
      this.validateImageFile(this.coverFile);
    }
  }

  private calculateDuration(file: File): void {
    const audio = new Audio();
    audio.preload = 'metadata';
    
    audio.onloadedmetadata = () => {
      this.duration = audio.duration;
    };
    
    audio.onerror = () => {
      this.duration = 0;
    };
    
    audio.src = URL.createObjectURL(file);
  }

  private validateAudioFile(file: File): void {
    const validFormats = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp3'];
    const maxSize = 10 * 1024 * 1024; 
    
    if (!validFormats.includes(file.type)) {
      this.notificationService.error('Format audio non supporté. Formats acceptés: MP3, WAV, OGG');
      this.audioFile = null;
      return;
    }
    
    if (file.size > maxSize) {
      this.notificationService.error(`Taille maximale dépassée (${maxSize / 1024 / 1024}MB)`);
      this.audioFile = null;
      return;
    }
  }

  private validateImageFile(file: File): void {
    const validFormats = ['image/jpeg', 'image/png', 'image/jpg'];
    
    if (!validFormats.includes(file.type)) {
      this.notificationService.error('Format image non supporté. Formats acceptés: JPEG, PNG');
      this.coverFile = null;
    }
  }

  async onSubmit(): Promise<void> {
    if (this.trackForm.invalid || !this.audioFile) {
      this.markFormGroupTouched(this.trackForm);
      return;
    }

    this.isLoading = true;

    try {
      await this.trackService.addTrack(
        this.audioFile,
        {
          title: this.trackForm.value.title,
          artist: this.trackForm.value.artist,
          genre: this.trackForm.value.genre,
          description: this.trackForm.value.description,
          duration: this.duration
        },
        this.coverFile ?? undefined
      );


      this.notificationService.success('Musique ajoutée avec succès');
      this.resetForm();
      this.close.emit();
    } catch (error: any) {
      this.notificationService.error(error.message || 'Erreur lors de l\'ajout');
    } finally {
      this.isLoading = false;
    }
  }

  private resetForm(): void {
    this.trackForm.reset();
    this.audioFile = null;
    this.coverFile = null;
    this.audioPreview = null;
    this.duration = 0;
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  get title() { return this.trackForm.get('title'); }
  get artist() { return this.trackForm.get('artist'); }
  get genre() { return this.trackForm.get('genre'); }
  get description() { return this.trackForm.get('description'); }
}