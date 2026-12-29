import { Routes } from '@angular/router';
import { PATHS } from '../../app.paths';

/** Each page stays lazy loaded: a shared link to a quote must not download the search of the list. */
export const quoteRoutes: Routes = [
  {
    path: '',
    title: $localize`:@@list.tabTitle:Toutes les citations · Loky No Context`,
    loadComponent: () => import('./quote-list-page/quote-list-page').then((m) => m.QuoteListPage),
  },
  {
    path: PATHS.quote,
    title: $localize`:@@app.name:Loky No Context`,
    loadComponent: () => import('./quote-page/quote-page').then((m) => m.QuotePage),
  },
];
