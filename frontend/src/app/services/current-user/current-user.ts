import { inject, Service, signal } from '@angular/core';
import { Observable, shareReplay, tap } from 'rxjs';
import { AuthService, UserResponse } from '../../api';

/** Who is logged in. The guard, the page and the footer share the answer, so that the backend is asked only once. */
@Service()
export class CurrentUserService {
  private readonly authService = inject(AuthService);

  private readonly knownUser = signal(false);

  /** Whether the last answer was a user. False until the back office asks: the public pages never do. */
  readonly loggedIn = this.knownUser.asReadonly();

  /** The last answer. After an error, it asks the backend again. */
  user = this.ask();

  /** Forgets the last answer. The backend is asked when somebody subscribes. */
  refresh(): Observable<UserResponse> {
    this.user = this.ask();
    return this.user;
  }

  logOut(): Observable<void> {
    return this.authService.logout().pipe(tap({ complete: () => this.knownUser.set(false) }));
  }

  private ask(): Observable<UserResponse> {
    return this.authService
      .getUser()
      .pipe(
        tap({ next: () => this.knownUser.set(true), error: () => this.knownUser.set(false) }),
        shareReplay(1),
      );
  }
}
