import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'library',
    pathMatch: 'full'
  },
  {
    path: 'library',
    loadComponent: () => import('./components/library/library-page/library-page').then(m => m.LibraryPageComponent)
  },
  {
    path: 'track/:id',
    loadComponent: () => import('./components/track-detail/track-detail-page/track-detail-page').then(m => m.TrackDetailPageComponent)
  },
  {
    path: '**',
    redirectTo: 'library'
  }
];