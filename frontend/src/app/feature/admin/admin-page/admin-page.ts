import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { AuthService } from '../../../api';
import { ADMIN_URL, HOME_URL } from '../../../app.paths';
import { CurrentUserService } from '../../../services/current-user/current-user';
import { PageFocusService } from '../../../services/page-focus/page-focus';
import { ErrorPage } from '../../../shared/error-page/error-page';
import { toErrorCode } from '../../../shared/error-page/to-error-code';

/** The entrance of the back office. `authGuard` has already sent away the people who may not see it. */
@Component({
  selector: 'app-admin-page',
  imports: [ErrorPage, MatButton, MatProgressSpinner],
  templateUrl: './admin-page.html',
  styleUrl: './admin-page.scss',
})
export class AdminPage {
  private readonly authService = inject(AuthService);
  private readonly currentUser = inject(CurrentUserService);
  private readonly pageFocus = inject(PageFocusService);
  private readonly router = inject(Router);

  protected readonly user = rxResource({ stream: () => this.currentUser.user });

  /** Undefined while the page tries again, so that a second error appears as a new one. */
  protected readonly errorCode = computed(() =>
    this.user.isLoading() ? undefined : toErrorCode(this.user.error()),
  );

  /** Opens the page again, so that the guard decides again: the session may have ended. */
  protected async tryAgain(): Promise<void> {
    const opened = await this.router.navigateByUrl(ADMIN_URL, { onSameUrlNavigation: 'reload' });
    if (!opened) {
      return;
    }
    this.user.reload();
    // The button that was clicked disappears.
    this.pageFocus.focusPage();
  }

  protected logOut(): void {
    this.authService.logout().subscribe({
      complete: () => this.router.navigateByUrl(HOME_URL),
      // The backend knows best whether the session still exists.
      error: () => this.tryAgain(),
    });
  }
}
