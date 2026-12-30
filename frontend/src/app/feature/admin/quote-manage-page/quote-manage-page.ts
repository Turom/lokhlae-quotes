import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { QuoteResponse } from '../../../api';
import { BackOfficeStateService } from '../../../services/back-office-state/back-office-state';
import { QuoteList } from '../../../shared/quote-list/quote-list';
import { QuoteSearch } from '../../../shared/quote-search/quote-search';
import { AdminNav } from '../admin-nav/admin-nav';
import { DeleteQuoteDialog, QUOTE_TO_DELETE_ID } from '../delete-quote-dialog/delete-quote-dialog';
import { QuoteRow } from '../quote-row/quote-row';

/** The list of the site in small rows, to find a quote, then edit or delete it. */
@Component({
  selector: 'app-quote-manage-page',
  imports: [AdminNav, QuoteList, QuoteRow, QuoteSearch],
  templateUrl: './quote-manage-page.html',
  styleUrl: './quote-manage-page.scss',
})
export class QuoteManagePage {
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly list = viewChild.required(QuoteList);

  protected readonly typed = inject(BackOfficeStateService).search;

  /** A space at the end does not start another search. */
  protected readonly search = computed(() => this.typed().trim());

  /** Hidden without loading the list again, which would return to its start. */
  protected readonly deletedIds = signal<ReadonlySet<number>>(new Set());

  protected askToDelete(quote: QuoteResponse): void {
    this.dialog
      .open<DeleteQuoteDialog, QuoteResponse, boolean>(DeleteQuoteDialog, {
        data: quote,
        role: 'alertdialog',
        ariaDescribedBy: QUOTE_TO_DELETE_ID,
      })
      .afterClosed()
      .subscribe((deleted) => {
        if (deleted) {
          this.removeFromList(quote);
        }
      });
  }

  private removeFromList(quote: QuoteResponse): void {
    // The button that was clicked disappears. The user stays at the same place in the list.
    this.list().focusBeside(quote);
    this.deletedIds.update((ids) => new Set(ids).add(quote.id));
    this.snackBar.open($localize`:@@admin.delete.done:Citation supprimée`);
  }
}
