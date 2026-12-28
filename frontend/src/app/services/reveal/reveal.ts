import { ApplicationRef, DOCUMENT, inject, Service } from '@angular/core';

/** Shows a change of the whole page in a circle that grows from an element. The animation is in _animations.scss. */
@Service()
export class RevealService {
  private readonly app = inject(ApplicationRef);
  private readonly document = inject(DOCUMENT);

  private latest?: ViewTransition;

  run(origin: Element, change: () => void): void {
    if (!this.canAnimate()) {
      change();
      return;
    }

    const root = this.document.documentElement;
    const { left, top, width, height } = origin.getBoundingClientRect();
    root.style.setProperty('--reveal-x', `${left + width / 2}px`);
    root.style.setProperty('--reveal-y', `${top + height / 2}px`);
    root.classList.add('reveal');

    const transition = this.document.startViewTransition(() => {
      change();
      // The browser takes its picture of the new page right after this function.
      this.app.tick();
    });
    this.latest = transition;

    // The browser may skip the animation, for example after a second click. The change is still made.
    transition.ready.catch(() => undefined);
    void transition.finished.finally(() => {
      if (this.latest === transition) {
        root.classList.remove('reveal');
      }
    });
  }

  private canAnimate(): boolean {
    // TypeScript says that startViewTransition() always exists, but older browsers don't have it.
    return (
      'startViewTransition' in this.document &&
      !this.document.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }
}
