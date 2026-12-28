import { Component, effect, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { QuoteResponse, QuotesService } from '../../api';
import { QuoteLayout } from '../../shared/quote-layout/quote-layout';
import { QuoteOnScreenService } from '../../services/quote-on-screen/quote-on-screen';

@Component({
  selector: 'app-home',
  imports: [MatButton, QuoteLayout],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly quotesService = inject(QuotesService);

  /** The quote to avoid, so that the button never shows the same one twice in a row. */
  private readonly except = signal<number | undefined>(undefined);

  protected readonly random = rxResource({
    params: () => ({ except: this.except() }),
    stream: ({ params }) => this.quotesService.getRandomQuote(params),
  });

  /** The last quote received. It stays on screen while the next one loads. */
  protected readonly quote = linkedSignal<QuoteResponse | undefined, QuoteResponse | undefined>({
    source: () => (this.random.hasValue() ? this.random.value() : undefined),
    computation: (received, previous) => received ?? previous?.value,
  }).asReadonly();

  constructor() {
    const quoteOnScreen = inject(QuoteOnScreenService);
    effect((onCleanup) => {
      quoteOnScreen.set(this.random.error() ? undefined : this.quote()?.id);
      // Also runs when the visitor leaves the page.
      onCleanup(() => quoteOnScreen.set(undefined));
    });
  }

  protected showAnother(): void {
    this.except.set(this.quote()?.id);
  }
}
