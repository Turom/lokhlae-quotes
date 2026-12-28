import { Routes } from '@angular/router';
import { PATHS } from './app.paths';

export const routes: Routes = [
  {
    path: PATHS.home,
    title: $localize`:@@app.name:Loky No Context`,
    loadComponent: () => import('./feature/home/home').then((m) => m.Home),
  },
  {
    path: PATHS.list,
    title: $localize`:@@list.tabTitle:Toutes les citations · Loky No Context`,
    loadComponent: () =>
      import('./feature/quote/quote-list-page/quote-list-page').then((m) => m.QuoteListPage),
  },
  {
    path: PATHS.quote,
    title: $localize`:@@app.name:Loky No Context`,
    loadComponent: () => import('./feature/quote/quote-page/quote-page').then((m) => m.QuotePage),
  },
  { path: '**', redirectTo: PATHS.home },
];
