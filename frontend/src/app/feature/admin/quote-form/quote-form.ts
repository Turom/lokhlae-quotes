import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import { Component, input, model, signal } from '@angular/core';
import {
  form,
  FormField,
  FormRoot,
  maxLength,
  pattern,
  required,
  validate,
} from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { catchError, firstValueFrom, map, Observable, of } from 'rxjs';
import { AppErrorCode } from '../../../model/app-error-code.model';
import { QuoteFormValue } from '../../../model/quote-form-value.model';
import { toErrorCode } from '../../../shared/error-page/to-error-code';
import { ActionError } from '../action-error/action-error';

/** The API refuses longer texts. */
const MAX_CONTENT_LENGTH = 2000;
const MAX_AUTHOR_LENGTH = 100;

/** The fields of a quote and the button that saves it, for a new quote and for an edit. */
@Component({
  selector: 'app-quote-form',
  imports: [
    ActionError,
    CdkTextareaAutosize,
    FormField,
    FormRoot,
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
  ],
  templateUrl: './quote-form.html',
  styleUrl: './quote-form.scss',
})
export class QuoteForm {
  readonly value = model.required<QuoteFormValue>();

  /** Sends the quote. When it fails, the form shows why and keeps the texts. */
  readonly save = input.required<(value: QuoteFormValue) => Observable<unknown>>();

  /** Whether the user can change the date. A new quote takes the current time. */
  readonly withDate = input(false);

  protected readonly maxContentLength = MAX_CONTENT_LENGTH;
  protected readonly errorCode = signal<AppErrorCode | undefined>(undefined);

  protected readonly form = form(
    this.value,
    (path) => {
      required(path.content);
      // Not only spaces and line breaks.
      pattern(path.content, /\S/);
      maxLength(path.content, MAX_CONTENT_LENGTH);
      maxLength(path.author, MAX_AUTHOR_LENGTH);
      required(path.postedAt, { when: () => this.withDate() });
      validate(path.postedAt, ({ value }) =>
        new Date(value()) > new Date() ? { kind: 'future' } : undefined,
      );
    },
    {
      submission: {
        action: () => this.send(),
        onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
      },
    },
  );

  /** Signal Forms only accepts a promise here. It keeps the button disabled until the end. */
  private send(): Promise<void> {
    this.errorCode.set(undefined);
    return firstValueFrom(
      this.save()(this.value()).pipe(
        // The empty form that follows has no error yet.
        map(() => this.form().reset()),
        catchError((error: unknown) => of(this.errorCode.set(toErrorCode(error)))),
      ),
    );
  }
}
