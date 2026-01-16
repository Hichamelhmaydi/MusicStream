import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AudioPlayerComponent } from './components/audio-player/audio-player';

@Component({
  selector: 'ms-root',
  standalone: true,
  imports: [RouterOutlet, AudioPlayerComponent],
  template: `
    <router-outlet></router-outlet>
    <ms-audio-player></ms-audio-player>
  `,
  styles: []
})
export class AppComponent {}