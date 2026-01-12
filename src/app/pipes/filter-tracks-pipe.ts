import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'filterTracks',
})
export class FilterTracksPipe implements PipeTransform {

  transform(value: unknown, ...args: unknown[]): unknown {
    return null;
  }

}
