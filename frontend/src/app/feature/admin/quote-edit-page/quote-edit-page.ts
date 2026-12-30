import { formatDate } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, numberAttribute } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { Observable, switchMap, tap } from 'rxjs';
import { QuoteResponse, QuotesAdminService, QuotesService } from '../../../api';
import { ADMIN_LIST_URL } from '../../../app.paths';
import { QuoteFormValue } from '../../../model/quote-form-value.model';
import { EMPTY_QUOTE } from '../../../services/back-office-state/back-office-state';
import { ErrorPage } from '../../../shared/error-page/error-page';
import { toErrorCode } from '../../../shared/error-page/to-error-code';
import { AdminNav } from '../admin-nav/admin-nav';
import { QuoteForm } from '../quote-form/quote-form';

/** Edits one quote, then returns to the list. */
@Component({
  selector: 'app-quote-edit-page',
  imports: [AdminNav, ErrorPage, MatProgressSpinner, QuoteForm],
  templateUrl: './quote-edit-page.html',
  styleUrl: './quote-edit-page.scss',
})
export class QuoteEditPage {
  private readonly quotesAdminService = inject(QuotesAdminService);
  private readonly quotesService = inject(QuotesService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  /** From the URL. A text that is not a number becomes NaN, which the API refuses. */
  readonly quoteId = input.required({ transform: numberAttribute });

  protected readonly quote = rxResource({
    params: () => ({ id: this.quoteId() }),
    stream: ({ params }) => this.quotesService.getQuote(params),
  });

  protected readonly errorCode = computed(() => toErrorCode(this.quote.error()));

  private readonly saved = computed(() =>
    this.quote.hasValue() ? toFormValue(this.quote.value()) : EMPTY_QUOTE,
  );

  /** The quote as it is saved, then with the changes of the user. */
  protected readonly value = linkedSignal(() => this.saved());

  protected readonly update = (value: QuoteFormValue): Observable<unknown> =>
    this.quotesAdminService
      .updateQuote({
        id: this.quoteId(),
        quoteRequest: {
          content: value.content,
          author: value.author,
          // Without a date, the quote keeps its own, with its seconds, which the field does not show.
          postedAt:
            value.postedAt === this.saved().postedAt
              ? undefined
              : new Date(value.postedAt).toISOString(),
        },
      })
      .pipe(
        tap(() => this.snackBar.open($localize`:@@admin.edit.done:Citation modifiée`)),
        // "Back" does not open the form again.
        switchMap(() => this.router.navigateByUrl(ADMIN_LIST_URL, { replaceUrl: true })),
      );
}

function toFormValue(quote: QuoteResponse): QuoteFormValue {
  return {
    content: quote.content,
    author: quote.author ?? '',
    // The format of a datetime-local field, the same in every language.
    postedAt: formatDate(quote.postedAt, "yyyy-MM-dd'T'HH:mm", 'en-US'),
  };
}
