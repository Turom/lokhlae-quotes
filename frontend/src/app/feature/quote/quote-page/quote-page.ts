import { Component, inject, input, numberAttribute } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { QuotesService } from '../../../api';
import { HOME_URL } from '../../../app.paths';
import { QuoteLayout } from '../../../shared/quote-layout/quote-layout';

/** The page behind a shared link. */
@Component({
  selector: 'app-quote-page',
  imports: [MatButton, QuoteLayout, RouterLink],
  templateUrl: './quote-page.html',
  styleUrl: './quote-page.scss',
})
export class QuotePage {
  private readonly quotesService = inject(QuotesService);

  protected readonly homeUrl = HOME_URL;

  /** From the URL. A text that is not a number becomes NaN, which the API refuses. */
  readonly quoteId = input.required({ transform: numberAttribute });

  protected readonly quote = rxResource({
    params: () => ({ id: this.quoteId() }),
    stream: ({ params }) => this.quotesService.getQuote(params),
  });
}
