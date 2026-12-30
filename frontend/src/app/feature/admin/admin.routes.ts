import { Routes } from '@angular/router';
import { MAT_SNACK_BAR_DEFAULT_OPTIONS, MatSnackBar } from '@angular/material/snack-bar';
import { PATHS } from '../../app.paths';
import { AdminPage } from './admin-page/admin-page';
import { authGuard } from './auth-guard';

/** Loaded only when somebody opens the back office, so the other pages download only its logout, in the footer. */
export const adminRoutes: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    // Also from one page to the next, and when a page opens itself again after an error.
    runGuardsAndResolvers: 'always',
    providers: [
      // Its own one, because the one of the whole app does not see the options below.
      MatSnackBar,
      {
        provide: MAT_SNACK_BAR_DEFAULT_OPTIONS,
        // At the bottom, it would cover the links of the back office.
        useValue: { duration: 3000, verticalPosition: 'top' },
      },
    ],
    children: [
      {
        path: '',
        title: $localize`:@@admin.tabTitle:Admin · Loky No Context`,
        component: AdminPage,
      },
      {
        path: PATHS.adminList,
        title: $localize`:@@admin.tabTitle:Admin · Loky No Context`,
        loadComponent: () =>
          import('./quote-manage-page/quote-manage-page').then((m) => m.QuoteManagePage),
      },
      {
        path: PATHS.adminQuote,
        title: $localize`:@@admin.tabTitle:Admin · Loky No Context`,
        loadComponent: () =>
          import('./quote-edit-page/quote-edit-page').then((m) => m.QuoteEditPage),
      },
    ],
  },
];
