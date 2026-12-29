import { DOCUMENT, inject, Service } from '@angular/core';
import { Router } from '@angular/router';
import { LOGIN_URL } from '../../app.paths';

/** Leaves the app for the login with Google, which ends on `/admin` or `/login-error`. */
@Service()
export class LoginService {
  private readonly location = inject(DOCUMENT).location;
  private readonly router = inject(Router);

  start(): void {
    if (this.router.navigated) {
      this.location.assign(LOGIN_URL);
    } else {
      // The visitor opened /admin directly. Kept in the history, it would send them to Google again at each "Back".
      this.location.replace(LOGIN_URL);
    }
  }
}
