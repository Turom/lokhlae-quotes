import { Service, signal } from '@angular/core';
import { QuoteFormValue } from '../../model/quote-form-value.model';

export const EMPTY_QUOTE: QuoteFormValue = {
  content: '',
  author: '',
  postedAt: '',
};

/** What the user typed in the back office, kept while they go from one of its pages to another. */
@Service()
export class BackOfficeStateService {
  /** The quote that is not added yet. */
  readonly newQuote = signal(EMPTY_QUOTE);

  /** The search of the list, still there after an edit. */
  readonly search = signal('');
}
