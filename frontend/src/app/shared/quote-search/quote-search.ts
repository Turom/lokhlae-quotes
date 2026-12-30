import { DecimalPipe } from '@angular/common';
import { Component, input, model } from '@angular/core';
import { debounce, form, FormField, maxLength } from '@angular/forms/signals';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';

/** The time without typing before a search starts, in milliseconds. */
const SEARCH_DELAY = 300;

/** The API refuses a longer text. */
const MAX_LENGTH = 200;

/** The search field above a list of quotes. */
@Component({
  selector: 'app-quote-search',
  imports: [DecimalPipe, FormField, MatFormField, MatInput, MatLabel],
  templateUrl: './quote-search.html',
  styleUrl: './quote-search.scss',
})
export class QuoteSearch {
  /** What the visitor typed, a moment after the last key. */
  readonly search = model('');

  /** How many quotes there are to search. The label shows it as soon as it is known. */
  readonly total = input<number>();

  protected readonly form = form(this.search, (path) => {
    debounce(path, SEARCH_DELAY);
    maxLength(path, MAX_LENGTH);
  });
}
