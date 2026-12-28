import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { inject, Service } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

/** The size of the window, with the breakpoints of Angular's CDK. */
@Service()
export class ScreenService {
  /** Wider than a phone held upright. */
  readonly wide = toSignal(
    inject(BreakpointObserver)
      .observe(Breakpoints.XSmall)
      .pipe(map(({ matches }) => !matches)),
    { requireSync: true },
  );
}
