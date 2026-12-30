import { computed, inject, linkedSignal, Signal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { QuoteList, QuoteResponse, QuotesService } from '../../api';

/**
 * The quotes that match a search, loaded in parts. A page creates it from its search, as it would do with `rxResource`,
 * then gives it to `<app-quote-list>`.
 */
export class QuoteListResource {
  private readonly quotesService = inject(QuotesService);

  /** The quotes deleted since the list was loaded. It leaves them out, without loading everything again. */
  private readonly deletedIds = signal<ReadonlySet<number>>(new Set());

  /** Where the part to load starts: the `next` of the one before. A new search returns to the first part, which has none. */
  private readonly after = linkedSignal<string, string | undefined>({
    source: () => this.search(),
    computation: () => undefined,
  });

  /** The part that was asked last. */
  private readonly part = rxResource({
    params: () => ({ after: this.after(), search: this.search() || undefined }),
    stream: ({ params }) => this.quotesService.listQuotes(params),
  });

  /** All the parts of this search, by where they start. They stay on screen while the next one loads. */
  private readonly parts = linkedSignal<
    { search: string; after?: string; part?: QuoteList },
    ReadonlyMap<string | undefined, QuoteList>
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

  private readonly loadedQuotes = computed(() =>
    [...this.parts().values()].flatMap((part) => part.quotes),
  );

  readonly shown = computed(() =>
    this.loadedQuotes().filter((quote) => !this.deletedIds().has(quote.id)),
  );

  /** How many quotes the site has, whatever the search. Undefined until the first answer. */
  readonly total = linkedSignal<number | undefined, number | undefined>({
    source: () => {
      const [firstPart] = this.parts().values();
      const deleted = this.loadedQuotes().length - this.shown().length;
      return firstPart && firstPart.total - deleted;
    },
    // While another search loads, there is no part. The label must not change for a moment.
    computation: (total, previous) => total ?? previous?.value,
  }).asReadonly();

  /** Where the next part starts. Null at the end of the list, undefined before the first part. */
  readonly next = computed(() => {
    const loadedParts = [...this.parts().values()];
    const lastPart = loadedParts.at(-1);
    return lastPart?.next;
  });

  readonly isLoading = this.part.isLoading;
  readonly error = this.part.error;

  constructor(readonly search: Signal<string>) {}

  loadNext(): void {
    this.after.set(this.next() ?? undefined);
  }

  /** After an error: asks for the same part again. */
  reload(): void {
    this.part.reload();
  }

  /** Leaves out a quote that was deleted. */
  remove(quote: QuoteResponse): void {
    this.deletedIds.update((ids) => new Set(ids).add(quote.id));
  }
}
