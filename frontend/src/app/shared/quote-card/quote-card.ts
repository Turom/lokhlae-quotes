import { DatePipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { QuoteResponse } from '../../api';
import { quoteUrl } from '../../app.paths';
import { ShareService } from '../../services/share/share';

/** One quote with its date and a share button. */
@Component({
  selector: 'app-quote-card',
  imports: [DatePipe, MatIconButton],
  templateUrl: './quote-card.html',
  styleUrl: './quote-card.scss',
  host: { '[class.animated]': 'animated()' },
})
export class QuoteCard {
  readonly quote = input.required<QuoteResponse>();

  /** Whether a new quote rises into place. Too heavy for a long list. */
  readonly animated = input(true);

  private readonly shareService = inject(ShareService);

  protected share(): void {
    const { author, content, id } = this.quote();
    const text = author ? `${content}\n— ${author}` : content;
    void this.shareService.share(text, quoteUrl(id));
  }
}
