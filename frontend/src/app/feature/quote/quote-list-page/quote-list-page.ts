import { Component, computed, signal } from '@angular/core';
import { QuoteList } from '../../../shared/quote-list/quote-list';
import { QuoteSearch } from '../../../shared/quote-search/quote-search';

/** All the quotes, newest first, with a search in their text and their author. */
@Component({
  selector: 'app-quote-list-page',
  imports: [QuoteList, QuoteSearch],
  templateUrl: './quote-list-page.html',
  styleUrl: './quote-list-page.scss',
})
export class QuoteListPage {
  protected readonly typed = signal('');

  /** A space at the end does not start another search. */
  protected readonly search = computed(() => this.typed().trim());
}
