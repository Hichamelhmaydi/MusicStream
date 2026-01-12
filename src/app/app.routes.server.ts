import { Routes } from '@angular/router';

export const routes: Routes = [
{
  path: 'track/:id',
  loadComponent: () =>
    import('./modules/track-detail/track-detail')
      .then(c => c.TrackDetail)
}
];
