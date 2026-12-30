import { Routes } from '@angular/router';
import { PATHS } from './app.paths';
import { Home } from './feature/home/home';

export const routes: Routes = [
  {
    path: PATHS.home,
    title: $localize`:@@app.name:Loky No Context`,
    // The only page that is not lazy loaded: it is the entrance of the site, and waiting for one more file would delay the quote.
    component: Home,
  },
  {
    path: PATHS.list,
    loadChildren: () => import('./feature/quote/quote.routes').then((m) => m.quoteRoutes),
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
  { path: '**', redirectTo: PATHS.home },
];
