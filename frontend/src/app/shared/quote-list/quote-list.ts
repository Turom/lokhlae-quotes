import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { QuoteResponse, QuotesService } from '../../api';
import { ErrorPage } from '../error-page/error-page';
import { toErrorCode } from '../error-page/to-error-code';
import { QuoteCard } from '../quote-card/quote-card';

/** One part of the list. It contains the next part, which is created when the visitor gets near the end. */
@Component({
  selector: 'app-quote-list',
  imports: [ErrorPage, MatProgressSpinner, NgTemplateOutlet, QuoteCard],
  templateUrl: './quote-list.html',
  styleUrl: './quote-list.scss',
})
export class QuoteList {
  private readonly quotesService = inject(QuotesService);
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');

  readonly search = input.required<string>();

  /** The `next` of the previous part. The first part has none. */
  readonly after = input<string>();

  /** The template that shows one quote, which it receives as `let-quote`. Without it, each quote is a `QuoteCard`. */
  readonly rowTemplate = input<TemplateRef<{ $implicit: QuoteResponse }>>();

  protected readonly part = rxResource({
    params: () => ({ after: this.after(), search: this.search() || undefined }),
    stream: ({ params }) => this.quotesService.listQuotes(params),
  });

  protected readonly errorCode = computed(() => toErrorCode(this.part.error()));

  protected tryAgain(): void {
    this.part.reload();
    // The button that was clicked disappears.
    this.list().nativeElement.focus({ preventScroll: true });
  }
}
