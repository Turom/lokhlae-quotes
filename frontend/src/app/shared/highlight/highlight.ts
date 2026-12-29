import { Component, computed, input } from '@angular/core';
import { splitMatches } from './split-matches';

/** A text where what the visitor searched stands out. See `highlight.md` in this folder. */
@Component({
  selector: 'app-highlight',
  templateUrl: './highlight.html',
  styleUrl: './highlight.scss',
})
export class Highlight {
  readonly text = input.required<string>();
  readonly search = input.required<string>();

  protected readonly parts = computed(() => splitMatches(this.text(), this.search()));
}
