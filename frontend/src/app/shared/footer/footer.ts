import { UpperCasePipe } from '@angular/common';
import { Component, computed, inject, LOCALE_ID } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { isActive, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { ADMIN_URL, HOME_URL, LIST_URL, quoteUrl } from '../../app.paths';
import { Language } from '../../model/language.model';
import { QuoteOnScreenService } from '../../services/quote-on-screen/quote-on-screen';
import { Icon } from '../icon/icon';
import { ICONS } from '../icon/icons';

const FRENCH: Language = {
  code: 'fr',
  name: 'Français',
  basePath: '',
};

const ENGLISH: Language = {
  code: 'en',
  name: 'English',
  basePath: '/en',
};

@Component({
  selector: 'app-footer',
  imports: [Icon, MatButton, MatIconButton, RouterLink, RouterLinkActive, UpperCasePipe],
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
})
export class Footer {
  private readonly router = inject(Router);
  private readonly quoteOnScreen = inject(QuoteOnScreenService).id;

  protected readonly icons = ICONS;
  protected readonly homeUrl = HOME_URL;
  protected readonly listUrl = LIST_URL;
  /** Its guard opens the login with Google when nobody is logged in. */
  protected readonly adminUrl = ADMIN_URL;
  /** The only long page: the header, with its link to the home page, is soon far away. */
  protected readonly onList = isActive(LIST_URL, this.router, { paths: 'exact' });
  protected readonly otherLanguage = inject(LOCALE_ID).startsWith('en') ? FRENCH : ENGLISH;

  /**
   * The current page in the other language, or the page of the quote when the home page shows one.
   * Not a routerLink, because each language is a separate app.
   */
  protected readonly otherLanguageUrl = computed(() => {
    const quoteId = this.quoteOnScreen();
    if (quoteId !== undefined) {
      return this.otherLanguage.basePath + quoteUrl(quoteId);
    }
    const page = this.router.lastSuccessfulNavigation()?.finalUrl?.toString() ?? HOME_URL;
    return this.otherLanguage.basePath + page;
  });
}
