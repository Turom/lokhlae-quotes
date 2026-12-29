import { Component, computed, input } from '@angular/core';
import { IconName, ICONS } from './icons';

/** An icon with the colour of the text around it. Screen readers skip it: the button or the link has the label. */
@Component({
  selector: 'app-icon',
  templateUrl: './icon.html',
  styleUrl: './icon.scss',
  host: { 'aria-hidden': 'true' },
})
export class Icon {
  readonly name = input.required<IconName>();

  protected readonly shape = computed(() => ICONS[this.name()]);
}
