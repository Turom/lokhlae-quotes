import { Component, computed, input } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { ErrorCode } from '../../../api';
import { HOME_URL, LOGIN_URL } from '../../../app.paths';
import { TapFill } from '../../../shared/tap-fill/tap-fill';

/**
 * Where a failed login ends. Google lets everybody through and only our backend refuses, so any curious visitor
 * can arrive here. Apart from the back office, so that they do not download it.
 */
@Component({
  selector: 'app-login-error-page',
  imports: [MatButton, RouterLink, TapFill],
  templateUrl: './login-error-page.html',
  styleUrl: './login-error-page.scss',
})
export class LoginErrorPage {
  protected readonly homeUrl = HOME_URL;
  protected readonly loginUrl = LOGIN_URL;

  /** From the URL, written by SecurityConfig.kt or by `authGuard`. */
  readonly code = input<string>();

  /** Google knows this person, but they may not use the back office. */
  protected readonly refused = computed(() => this.code() === ErrorCode.Forbidden);
}
