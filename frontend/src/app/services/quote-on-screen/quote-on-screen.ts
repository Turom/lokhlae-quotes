import { Service, signal } from '@angular/core';

/** The random quote of the home page, whose URL does not say which one it is. */
@Service()
export class QuoteOnScreenService {
  private readonly current = signal<number | undefined>(undefined);

  /** Undefined on the other pages. */
  readonly id = this.current.asReadonly();

  set(id: number | undefined): void {
    this.current.set(id);
  }
}
