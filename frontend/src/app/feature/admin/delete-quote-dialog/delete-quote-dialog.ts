import { Component, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { ErrorCode, QuoteResponse, QuotesAdminService } from '../../../api';
import { AppErrorCode } from '../../../model/app-error-code.model';
import { toErrorCode } from '../../../shared/error-page/to-error-code';
import { ActionError } from '../action-error/action-error';

/** The element with the text of the quote. Screen readers read it when the dialog opens. */
export const QUOTE_TO_DELETE_ID = 'quote-to-delete';

/** Asks before it deletes a quote, because nobody can bring it back. Closes with `true` when the quote is gone. */
@Component({
  selector: 'app-delete-quote-dialog',
  imports: [
    ActionError,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
  ],
  templateUrl: './delete-quote-dialog.html',
  styleUrl: './delete-quote-dialog.scss',
})
export class DeleteQuoteDialog {
  private readonly dialogRef = inject<MatDialogRef<DeleteQuoteDialog, boolean>>(MatDialogRef);
  private readonly quotesAdminService = inject(QuotesAdminService);

  protected readonly contentId = QUOTE_TO_DELETE_ID;
  protected readonly quote = inject<QuoteResponse>(MAT_DIALOG_DATA);
  protected readonly deleting = signal(false);
  protected readonly errorCode = signal<AppErrorCode | undefined>(undefined);

  protected confirm(): void {
    this.setDeleting(true);
    this.errorCode.set(undefined);
    this.quotesAdminService.deleteQuote({ id: this.quote.id }).subscribe({
      complete: () => this.dialogRef.close(true),
      error: (error: unknown) => {
        const code = toErrorCode(error);
        if (code === ErrorCode.QuoteNotFound) {
          // The other user was faster.
          this.dialogRef.close(true);
        } else {
          this.errorCode.set(code);
          this.setDeleting(false);
        }
      },
    });
  }

  /** Meanwhile the dialog stays open. Closed too early, it would leave a deleted quote in the list. */
  private setDeleting(deleting: boolean): void {
    this.deleting.set(deleting);
    this.dialogRef.disableClose = deleting;
  }
}
