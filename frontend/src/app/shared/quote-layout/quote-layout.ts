import { Component, computed, inject, input, output } from '@angular/core';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { QuoteResponse } from '../../api';
import { PageFocusService } from '../../services/page-focus/page-focus';
import { ScreenService } from '../../services/screen/screen';
import { ErrorPage } from '../error-page/error-page';
import { toErrorCode } from '../error-page/to-error-code';
import { QuoteCard } from '../quote-card/quote-card';
import { TapFill } from '../tap-fill/tap-fill';

/**
 * The content of a page that shows one quote, with the big button of the page inside its tag.
 * It also shows the loading and the errors.
 */
@Component({
  selector: 'app-quote-layout',
  imports: [ErrorPage, MatProgressSpinner, QuoteCard, TapFill],
  templateUrl: './quote-layout.html',
  styleUrl: './quote-layout.scss',
  host: { '[class.wide]': 'wide()' },
})
export class QuoteLayout {
  private readonly pageFocus = inject(PageFocusService);

  protected readonly wide = inject(ScreenService).wide;

  /** Undefined until the first one arrives. */
  readonly quote = input.required<QuoteResponse | undefined>();
  readonly loading = input.required<boolean>();
  readonly error = input.required<unknown>();

  /** The visitor wants to try again after an error. */
  readonly retry = output<void>();

  /** Undefined while the page tries again, so that a second error appears as a new one. */
  protected readonly errorCode = computed(() =>
    this.loading() ? undefined : toErrorCode(this.error()),
  );

  protected tryAgain(): void {
    this.retry.emit();
    // The button that was clicked disappears.
    this.pageFocus.focusPage();
  }
}
