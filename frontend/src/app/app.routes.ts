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
    loadChildren: () => import('./feature/quote/quote.routes').then((m) => m.quoteRoutes),
  },
  {
    path: PATHS.admin,
    title: $localize`:@@app.name:Loky No Context`,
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
