import { DatePipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { QuoteResponse } from '../../api';
import { quoteUrl } from '../../app.paths';
import { ShareService } from '../../services/share/share';
import { Highlight } from '../highlight/highlight';
import { Icon } from '../icon/icon';
import { ICONS } from '../icon/icons';

/** One quote with its date and a share button. */
@Component({
  selector: 'app-quote-card',
  imports: [DatePipe, Highlight, Icon, MatIconButton],
  templateUrl: './quote-card.html',
  styleUrl: './quote-card.scss',
  host: { '[class.animated]': 'animated()' },
})
export class QuoteCard {
  readonly quote = input.required<QuoteResponse>();

  /** What to highlight in the quote and its author. */
  readonly highlight = input('');

  /** Whether a new quote rises into place. Too heavy for a long list. */
  readonly animated = input(true);

  private readonly shareService = inject(ShareService);

  protected readonly icons = ICONS;

  protected share(): void {
    void this.shareService.share(quoteUrl(this.quote().id));
  }
}
