import { Component, computed, ElementRef, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { QuotesService } from '../../../api';
import { ErrorPage } from '../../../shared/error-page/error-page';
import { toErrorCode } from '../../../shared/error-page/to-error-code';
import { QuoteCard } from '../../../shared/quote-card/quote-card';

/** One part of the list. It contains the next part, which is created when the visitor gets near the end. */
@Component({
  selector: 'app-quote-list',
  imports: [ErrorPage, MatProgressSpinner, QuoteCard],
  templateUrl: './quote-list.html',
  styleUrl: './quote-list.scss',
  host: { tabindex: '-1' },
})
export class QuoteList {
  private readonly quotesService = inject(QuotesService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly search = input.required<string>();

  /** The ID of the last quote of the previous part. The first part has none. */
  readonly after = input<number>();

  protected readonly part = rxResource({
    params: () => ({ after: this.after(), search: this.search() || undefined }),
    stream: ({ params }) => this.quotesService.listQuotes(params),
  });

  protected readonly errorCode = computed(() => toErrorCode(this.part.error()));

  protected tryAgain(): void {
    this.part.reload();
    // The button that was clicked disappears.
    this.element.nativeElement.focus({ preventScroll: true });
  }
}
