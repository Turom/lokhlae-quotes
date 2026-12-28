import { Component, computed, signal } from '@angular/core';
import { debounce, form, FormField, maxLength } from '@angular/forms/signals';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { QuoteList } from '../quote-list/quote-list';

/** The time without typing before a search starts, in milliseconds. */
const SEARCH_DELAY = 300;

/** The API refuses a longer text. */
const MAX_LENGTH = 200;

/** All the quotes, newest first, with a search in their text and their author. */
@Component({
  selector: 'app-quote-list-page',
  imports: [FormField, MatFormField, MatInput, MatLabel, QuoteList],
  templateUrl: './quote-list-page.html',
  styleUrl: './quote-list-page.scss',
})
export class QuoteListPage {
  private readonly model = signal({ search: '' });

  protected readonly form = form(this.model, (path) => {
    debounce(path.search, SEARCH_DELAY);
    maxLength(path.search, MAX_LENGTH);
  });

  /** A space at the end does not start another search. */
  protected readonly search = computed(() => this.model().search.trim());
}
