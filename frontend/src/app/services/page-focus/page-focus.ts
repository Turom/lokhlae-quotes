import { InputModalityDetector } from '@angular/cdk/a11y';
import { afterNextRender, DOCUMENT, inject, Injector, Service } from '@angular/core';

/**
 * Moves the focus to the element of the page that has the attribute data-page-focus.
 * Without it, the focus is lost with the link that was clicked, and screen readers say nothing.
 */
@Service()
export class PageFocusService {
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  // Created with the app, so that it knows about the click that opens the second page.
  private readonly inputModality = inject(InputModalityDetector);

  private firstPage = true;

  /** The router opened another page. It does not count when only the parameters of the page change. */
  pageOpened(): void {
    // The browser takes care of the first page.
    if (!this.firstPage) {
      this.focusPage();
    }
    this.firstPage = false;
  }

  /** Also for a page that replaces its content, such as an error. */
  focusPage(): void {
    afterNextRender(
      () => {
        const element = this.document.querySelector<HTMLElement>('main [data-page-focus]');
        if (element) {
          this.focus(element);
        }
      },
      { injector: this.injector },
    );
  }

  /** Moves the focus to an element, and shows it only to a visitor who uses the keyboard. */
  focus(element: HTMLElement): void {
    // Without this, Safari also shows the focus after a tap, and the big button stays purple.
    element.focus({ focusVisible: this.inputModality.mostRecentModality === 'keyboard' });
  }
}
