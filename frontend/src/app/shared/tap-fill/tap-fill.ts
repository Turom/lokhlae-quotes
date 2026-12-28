import { Directive, signal } from '@angular/core';

/** Long enough to see the circle grow. Its speed is in `scss/_button-fill.scss`. */
const DURATION = 350;

/**
 * Keeps the purple of the big button for a moment after a click. A tap can be too short to see it,
 * and a touch screen has no hover.
 */
@Directive({
  selector: '[appTapFill]',
  host: { '[class.tapped]': 'tapped()', '(click)': 'fill()' },
})
export class TapFill {
  protected readonly tapped = signal(false);
  private timer?: ReturnType<typeof setTimeout>;

  protected fill(): void {
    clearTimeout(this.timer);
    this.tapped.set(true);
    this.timer = setTimeout(() => this.tapped.set(false), DURATION);
  }
}
