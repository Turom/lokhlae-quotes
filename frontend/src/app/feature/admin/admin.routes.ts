import { Routes } from '@angular/router';
import { AdminPage } from './admin-page/admin-page';
import { authGuard } from './auth-guard';

/** Loaded only when somebody opens the back office, so the other pages download nothing about the login. */
export const adminRoutes: Routes = [
  {
    path: '',
    component: AdminPage,
    canActivate: [authGuard],
    // Also when the page opens itself again, after an error.
    runGuardsAndResolvers: 'always',
  },
];
