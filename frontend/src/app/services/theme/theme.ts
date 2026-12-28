import { DOCUMENT, effect, inject, Service, signal } from '@angular/core';
import { Theme } from '../../model/theme.model';

/** Also read by public/theme.js. */
const STORAGE_KEY = 'theme';

/** Dark until the visitor chooses. The browser remembers the choice. */
@Service()
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly current = signal<Theme>(this.readSaved() ?? 'dark');

  readonly theme = this.current.asReadonly();

  constructor() {
    // Material's colours use light-dark(), which follows color-scheme.
    effect(() => {
      this.document.documentElement.style.colorScheme = this.current();
    });
  }

  toggle(): void {
    const theme: Theme = this.current() === 'dark' ? 'light' : 'dark';
    this.current.set(theme);
    this.save(theme);
  }

  private readSaved(): Theme | undefined {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'light' || saved === 'dark' ? saved : undefined;
    } catch {
      // The browser blocks the storage.
      return undefined;
    }
  }

  private save(theme: Theme): void {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // The browser blocks the storage: the choice lasts until the page is closed.
    }
  }
}
