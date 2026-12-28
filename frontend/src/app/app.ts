import { Component, inject } from '@angular/core';
import { MatToolbar } from '@angular/material/toolbar';
import { RouterLink, RouterOutlet } from '@angular/router';
import { HOME_URL } from './app.paths';
import { PageFocusService } from './services/page-focus/page-focus';
import { Footer } from './shared/footer/footer';
import { ThemeToggle } from './shared/theme-toggle/theme-toggle';

@Component({
  selector: 'app-root',
  imports: [Footer, MatToolbar, RouterLink, RouterOutlet, ThemeToggle],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly homeUrl = HOME_URL;
  protected readonly pageFocus = inject(PageFocusService);
}
