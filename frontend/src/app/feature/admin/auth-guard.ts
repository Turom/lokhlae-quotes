import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, NEVER, of } from 'rxjs';
import { ErrorCode } from '../../api';
import { LOGIN_ERROR_URL } from '../../app.paths';
import { CurrentUserService } from '../../services/current-user/current-user';
import { LoginService } from '../../services/login/login';
import { toErrorCode } from '../../shared/error-page/to-error-code';

/**
 * Lets in only the people who are logged in and may use the back office.
 * It is only for comfort: the backend protects the data.
 */
export const authGuard: CanActivateFn = () => {
  const login = inject(LoginService);
  const router = inject(Router);
  // Each visit asks again: the session may have ended.
  return inject(CurrentUserService)
    .refresh()
    .pipe(
      map(() => true),
      catchError((error: unknown) => {
        switch (toErrorCode(error)) {
          case ErrorCode.Unauthenticated:
            login.start();
            // The browser is leaving: the page on screen stays until then.
            return NEVER;
          case ErrorCode.Forbidden:
            // Logged in, but not allowed any more. Not sent to Google at once, which could turn in circles.
            return of(
              router.createUrlTree([LOGIN_ERROR_URL], {
                queryParams: { code: ErrorCode.Forbidden },
              }),
            );
          default:
            // The page shows the other errors.
            return of(true);
        }
      }),
    );
};
