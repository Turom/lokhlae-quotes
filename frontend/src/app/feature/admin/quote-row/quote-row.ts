import { DatePipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { QuoteResponse } from '../../../api';
import { adminQuoteUrl } from '../../../app.paths';
import { Highlight } from '../../../shared/highlight/highlight';
import { Icon } from '../../../shared/icon/icon';
import { ADMIN_ICONS } from '../admin-icons';

/** One quote in the list of the back office. The row opens the edit page, and its button deletes. */
@Component({
  selector: 'app-quote-row',
  imports: [DatePipe, Highlight, Icon, MatIconButton, RouterLink],
  templateUrl: './quote-row.html',
  styleUrl: './quote-row.scss',
})
export class QuoteRow {
  readonly quote = input.required<QuoteResponse>();

  /** What to highlight in the quote and its author. */
  readonly highlight = input('');

  /** The user wants to delete the quote, and has not confirmed it yet. */
  readonly delete = output<void>();

  protected readonly icons = ADMIN_ICONS;
  protected readonly editUrl = computed(() => adminQuoteUrl(this.quote().id));
}
