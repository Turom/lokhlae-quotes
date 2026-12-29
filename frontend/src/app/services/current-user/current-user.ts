import { inject, Service } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { AuthService, UserResponse } from '../../api';

/** Who is logged in. The guard and the page share the answer, so that the backend is asked only once. */
@Service()
export class CurrentUserService {
  private readonly authService = inject(AuthService);

  /** The last answer. After an error, it asks the backend again. */
  user = this.ask();

  /** Forgets the last answer. The backend is asked when somebody subscribes. */
  refresh(): Observable<UserResponse> {
    this.user = this.ask();
    return this.user;
  }

  private ask(): Observable<UserResponse> {
    return this.authService.getUser().pipe(shareReplay(1));
  }
}
