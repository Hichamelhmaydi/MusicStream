import { Pipe, PipeTransform } from '@angular/core';
import { Track } from '../modules/track.model';

@Pipe({
  name: 'filterTracks',
  standalone: true
})
export class FilterTracksPipe implements PipeTransform {
  transform(tracks: Track[], search: string, genre: string, artist: string): Track[] {
    if (!tracks) return [];
    
    return tracks.filter(track => {
      const matchesSearch = !search || 
        track.title.toLowerCase().includes(search.toLowerCase()) ||
        track.artist.toLowerCase().includes(search.toLowerCase());
      
      const matchesGenre = !genre || track.genre === genre;
      const matchesArtist = !artist || track.artist === artist;
      
      return matchesSearch && matchesGenre && matchesArtist;
    });
  }
}