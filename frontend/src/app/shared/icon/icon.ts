import { Component, input } from '@angular/core';
import { IconShape } from '../../model/icon-shape.model';

/** An icon with the colour of the text around it. Screen readers skip it: the button or the link has the label. */
@Component({
  selector: 'app-icon',
  templateUrl: './icon.html',
  styleUrl: './icon.scss',
  host: { 'aria-hidden': 'true' },
})
export class Icon {
  readonly icon = input.required<IconShape>();
}
