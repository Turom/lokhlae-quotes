import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  TemplateRef,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { QuoteList as QuoteListPart, QuoteResponse, QuotesService } from '../../api';
import { PageFocusService } from '../../services/page-focus/page-focus';
import { ErrorPage } from '../error-page/error-page';
import { toErrorCode } from '../error-page/to-error-code';
import { QuoteCard } from '../quote-card/quote-card';

/** The quotes that match a search. It loads them in parts: the next one when the visitor gets near the end. */
@Component({
  selector: 'app-quote-list',
  imports: [ErrorPage, MatProgressSpinner, NgTemplateOutlet, QuoteCard],
  templateUrl: './quote-list.html',
  styleUrl: './quote-list.scss',
})
export class QuoteList {
  private readonly quotesService = inject(QuotesService);
  private readonly pageFocus = inject(PageFocusService);
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly items = viewChildren<ElementRef<HTMLElement>>('item');

  /** Only there when the visitor is near the end of the list. It disappears while the next part loads. */
  private readonly nearEnd = viewChild<ElementRef<HTMLElement>>('nearEnd');

  readonly search = input.required<string>();

  /** The quotes deleted since the list was loaded. It leaves them out, without loading everything again. */
  readonly deletedIds = input<ReadonlySet<number>>(new Set());

  /** The template that shows one quote, which it receives as `let-quote`. Without it, each quote is a `QuoteCard`. */
  readonly rowTemplate = input<TemplateRef<{ $implicit: QuoteResponse }>>();

  /** Where the part to load starts: the `next` of the one before. A new search returns to the first part, which has none. */
  private readonly after = linkedSignal<string, string | undefined>({
    source: this.search,
    computation: () => undefined, // will be populated by the associated effect
  });

  /** The part that was asked last. */
  protected readonly part = rxResource({
    params: () => ({ after: this.after(), search: this.search() || undefined }),
    stream: ({ params }) => this.quotesService.listQuotes(params),
  });

  /** All the parts of this search, by where they start. They stay on screen while the next one loads. */
  private readonly parts = linkedSignal<
    { search: string; after?: string; part?: QuoteListPart },
    ReadonlyMap<string | undefined, QuoteListPart>
  >({
    source: () => ({
      search: this.search(),
      after: this.after(),
      part: this.part.hasValue() ? this.part.value() : undefined,
    }),
    computation: ({ search, after, part }, previous) => {
      const parts = previous?.source.search === search ? previous.value : new Map();
      return part ? new Map(parts).set(after, part) : parts;
    },
  });

  protected readonly quotes = computed(() =>
    [...this.parts().values()]
      .flatMap((part) => part.quotes)
      .filter((quote) => !this.deletedIds().has(quote.id)),
  );

  /** Where the next part starts. Null at the end of the list, undefined before the first part. */
  protected readonly next = computed(() => {
    const loadedParts = [...this.parts().values()];
    const lastPart = loadedParts.at(-1);
    return lastPart?.next;
  });

  protected readonly errorCode = computed(() => toErrorCode(this.part.error()));

  constructor() {
    effect(() => {
      if (this.nearEnd()) {
        this.after.set(untracked(this.next) ?? undefined);
      }
    });
  }

  /** For a quote that is about to be deleted: focuses the one after, or the one before at the end, or the list if it is alone. */
  focusBeside(quote: QuoteResponse): void {
    const index = this.quotes().findIndex(({ id }) => id === quote.id);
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
    this.part.reload();
    // The button that was clicked disappears.
    this.list().nativeElement.focus({ preventScroll: true });
  }
}
