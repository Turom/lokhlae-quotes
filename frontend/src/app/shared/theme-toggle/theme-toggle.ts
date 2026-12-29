import { Component, computed, ElementRef, inject } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { RevealService } from '../../services/reveal/reveal';
import { ThemeService } from '../../services/theme/theme';
import { Icon } from '../icon/icon';
import { ICONS } from '../icon/icons';

@Component({
  selector: 'app-theme-toggle',
  imports: [Icon, MatIconButton],
  templateUrl: './theme-toggle.html',
  styleUrl: './theme-toggle.scss',
})
export class ThemeToggle {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly revealService = inject(RevealService);
  private readonly themeService = inject(ThemeService);

  protected readonly icons = ICONS;
  protected readonly dark = computed(() => this.themeService.theme() === 'dark');

  protected toggle(): void {
    this.revealService.run(this.element.nativeElement, () => this.themeService.toggle());
  }
}
