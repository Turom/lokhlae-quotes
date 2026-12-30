import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { filter, from, Observable, tap } from 'rxjs';
import { QuotesAdminService } from '../../../api';
import { ADMIN_URL } from '../../../app.paths';
import { QuoteFormValue } from '../../../model/quote-form-value.model';
import {
  BackOfficeStateService,
  EMPTY_QUOTE,
} from '../../../services/back-office-state/back-office-state';
import { CurrentUserService } from '../../../services/current-user/current-user';
import { PageFocusService } from '../../../services/page-focus/page-focus';
import { ErrorPage } from '../../../shared/error-page/error-page';
import { toErrorCode } from '../../../shared/error-page/to-error-code';
import { AdminNav } from '../admin-nav/admin-nav';
import { QuoteForm } from '../quote-form/quote-form';

/** The entrance of the back office, where a user adds a quote. `authGuard` has already sent away the people who may not see it. */
@Component({
  selector: 'app-admin-page',
  imports: [AdminNav, ErrorPage, MatProgressSpinner, QuoteForm],
  templateUrl: './admin-page.html',
  styleUrl: './admin-page.scss',
})
export class AdminPage {
  private readonly currentUser = inject(CurrentUserService);
  private readonly pageFocus = inject(PageFocusService);
  private readonly quotesAdminService = inject(QuotesAdminService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly newQuote = inject(BackOfficeStateService).newQuote;

  protected readonly user = rxResource({ stream: () => this.currentUser.user });

  /** Undefined while the page tries again, so that a second error appears as a new one. */
  protected readonly errorCode = computed(() =>
    this.user.isLoading() ? undefined : toErrorCode(this.user.error()),
  );

  protected readonly add = ({ content, author }: QuoteFormValue): Observable<unknown> =>
    this.quotesAdminService.createQuote({ quoteRequest: { content, author } }).pipe(
      tap(() => {
        // Ready for the next one.
        this.newQuote.set(EMPTY_QUOTE);
        this.snackBar.open($localize`:@@admin.add.done:Citation ajoutée`);
      }),
    );

  /** Opens the page again, so that the guard decides again: the session may have ended. */
  protected tryAgain(): void {
    from(this.router.navigateByUrl(ADMIN_URL, { onSameUrlNavigation: 'reload' }))
      .pipe(filter((opened) => opened))
      .subscribe(() => {
        this.user.reload();
        // The button that was clicked disappears.
        this.pageFocus.focusPage();
      });
  }
}
