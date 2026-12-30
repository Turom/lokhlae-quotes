import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  TemplateRef,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { QuoteResponse } from '../../api';
import { PageFocusService } from '../../services/page-focus/page-focus';
import { ErrorPage } from '../error-page/error-page';
import { toErrorCode } from '../error-page/to-error-code';
import { QuoteCard } from '../quote-card/quote-card';
import { QuoteListResource } from './quote-list-resource';

/** Shows the quotes of a `QuoteListResource`, and asks for the next ones when the visitor gets near the end. */
@Component({
  selector: 'app-quote-list',
  imports: [ErrorPage, MatProgressSpinner, NgTemplateOutlet, QuoteCard],
  templateUrl: './quote-list.html',
  styleUrl: './quote-list.scss',
})
export class QuoteList {
  private readonly pageFocus = inject(PageFocusService);
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly items = viewChildren<ElementRef<HTMLElement>>('item');

  /** Only there when the visitor is near the end of the list. It disappears while the next part loads. */
  private readonly nearEnd = viewChild<ElementRef<HTMLElement>>('nearEnd');

  readonly quotes = input.required<QuoteListResource>();

  /** The template that shows one quote, which it receives as `let-quote`. Without it, each quote is a `QuoteCard`. */
  readonly rowTemplate = input<TemplateRef<{ $implicit: QuoteResponse }>>();

  protected readonly errorCode = computed(() => toErrorCode(this.quotes().error()));

  constructor() {
    effect(() => {
      if (this.nearEnd()) {
        untracked(() => this.quotes().loadNext());
      }
    });
  }

  /** For a quote that is about to be deleted: focuses the one after, or the one before at the end, or the list if it is alone. */
  focusBeside(quote: QuoteResponse): void {
    const index = this.quotes()
      .shown()
      .findIndex(({ id }) => id === quote.id);
    if (!this.focusItem(index + 1) && !this.focusItem(index - 1)) {
      this.list().nativeElement.focus({ preventScroll: true });
    }
  }

  /** Up and down: goes to the quote before or after. At both ends of the list, the arrow scrolls the page as usual. */
  protected moveToQuote(event: Event, step: 1 | -1): void {
    if (this.focusItem(this.itemOf(event) + step)) {
      // Otherwise the page scrolls too.
      event.preventDefault();
    }
  }

  /** Focuses the first link or button of a quote. Returns false when there is no such quote. */
  private focusItem(index: number): boolean {
    const item = this.items()[index]?.nativeElement;
    // It depends on `rowTemplate`, so only the page itself can tell.
    const target = item?.querySelector<HTMLElement>('a, button');
    if (!target) {
      return false;
    }
    this.pageFocus.focus(target);
    // The focus only shows the button, which is at the end of a card. This shows the whole quote.
    item.scrollIntoView({ block: 'nearest' });
    return true;
  }

  private itemOf(event: Event): number {
    return this.items().findIndex(({ nativeElement }) =>
      nativeElement.contains(event.target as Node),
    );
  }

  protected tryAgain(): void {
    this.quotes().reload();
    // The button that was clicked disappears.
    this.list().nativeElement.focus({ preventScroll: true });
  }
}
