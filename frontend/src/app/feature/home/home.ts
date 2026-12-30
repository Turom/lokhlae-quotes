import {
  Component,
  effect,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { Router } from '@angular/router';
import { QuoteResponse, QuotesService } from '../../api';
import { HOME_URL } from '../../app.paths';
import { QuoteLayout } from '../../shared/quote-layout/quote-layout';
import { QuoteOnScreenService } from '../../services/quote-on-screen/quote-on-screen';

/**
 * A random quote, or the one of the URL behind a shared link. One component for both pages: the button stays the same
 * element when the visitor goes from a shared quote to a random one, so its animation is not cut.
 */
@Component({
  selector: 'app-home',
  imports: [MatButton, QuoteLayout],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly quotesService = inject(QuotesService);
  private readonly router = inject(Router);

  /** From the URL. Undefined on the home page. A text that is not a number becomes NaN, which the API refuses. */
  readonly quoteId = input(undefined, {
    transform: (id: string | undefined) => (id === undefined ? undefined : numberAttribute(id)),
  });

  /** The quote to avoid, so that the button never shows the same one twice in a row. */
  private readonly except = signal<number | undefined>(undefined);

  protected readonly received = rxResource({
    params: () => {
      const id = this.quoteId();
      return id === undefined ? { except: this.except() } : { id };
    },
    stream: ({ params }) =>
      params.id === undefined
        ? this.quotesService.getRandomQuote(params)
        : this.quotesService.getQuote(params),
  });

  /** The last quote received. It stays on screen while the next one loads. */
  protected readonly quote = linkedSignal<QuoteResponse | undefined, QuoteResponse | undefined>({
    source: () => (this.received.hasValue() ? this.received.value() : undefined),
    computation: (received, previous) => received ?? previous?.value,
  }).asReadonly();

  constructor() {
    const quoteOnScreen = inject(QuoteOnScreenService);
    effect((onCleanup) => {
      quoteOnScreen.set(this.received.error() ? undefined : this.quote()?.id);
      // Also runs when the visitor leaves the page.
      onCleanup(() => quoteOnScreen.set(undefined));
    });
  }

  protected showAnother(): void {
    this.except.set(this.quote()?.id);
    if (this.quoteId() !== undefined) {
      this.removeQuoteIdFromUrl();
    }
  }

  /** From `/quotes/6` to `/`. The component stays, and `quoteId` becomes undefined, which asks for a random quote. */
  private removeQuoteIdFromUrl(): void {
    void this.router.navigateByUrl(HOME_URL);
  }
}
