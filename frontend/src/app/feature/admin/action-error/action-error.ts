import { Component, computed, input } from '@angular/core';
import { ErrorCode } from '../../../api';
import { LOGIN_URL } from '../../../app.paths';
import { AppErrorCode } from '../../../model/app-error-code.model';
import { ERROR_MESSAGES } from '../../../shared/error-page/error-page';

/** Why a change was not saved. Unlike `ErrorPage`, it leaves the page as it is, with what the user typed. */
@Component({
  selector: 'app-action-error',
  templateUrl: './action-error.html',
  styleUrl: './action-error.scss',
})
export class ActionError {
  readonly code = input.required<AppErrorCode>();

  protected readonly loginUrl = LOGIN_URL;
  protected readonly message = computed(() => ERROR_MESSAGES[this.code()]);
  protected readonly sessionEnded = computed(() => this.code() === ErrorCode.Unauthenticated);
}
