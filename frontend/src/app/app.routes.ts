import { Routes } from '@angular/router';
import { homeOrQuote, PATHS } from './app.paths';
import { Home } from './feature/home/home';

export const routes: Routes = [
  {
    // The home page and the page of a quote are one route, so that the router keeps the same component between them.
    matcher: homeOrQuote,
    title: $localize`:@@app.name:Loky No Context`,
    // The only page that is not lazy loaded: it is the entrance of the site, and waiting for one more file would delay the quote.
    component: Home,
  },
  {
    path: PATHS.list,
    title: $localize`:@@list.tabTitle:Toutes les citations · Loky No Context`,
    loadComponent: () =>
      import('./feature/quote/quote-list-page/quote-list-page').then((m) => m.QuoteListPage),
  },
  {
    path: PATHS.admin,
    loadChildren: () => import('./feature/admin/admin.routes').then((m) => m.adminRoutes),
  },
  {
    path: PATHS.loginError,
    title: $localize`:@@app.name:Loky No Context`,
    loadComponent: () =>
      import('./feature/login-error/login-error-page/login-error-page').then(
        (m) => m.LoginErrorPage,
      ),
  },
  {
    path: PATHS.help,
    title: $localize`:@@help.tabTitle:Aide · Loky No Context`,
    loadComponent: () => import('./feature/help/help-page/help-page').then((m) => m.HelpPage),
  },
  { path: '**', redirectTo: PATHS.home },
];
