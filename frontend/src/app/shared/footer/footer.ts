import { UpperCasePipe } from '@angular/common';
import { Component, computed, inject, injectAsync, LOCALE_ID } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import type { MatSnackBarRef, TextOnlySnackBar } from '@angular/material/snack-bar';
import { isActive, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { ErrorCode } from '../../api';
import { ADMIN_URL, HOME_URL, LIST_URL, PATHS, QUOTE_PATH, quoteUrl } from '../../app.paths';
import { Language } from '../../model/language.model';
import { routePath } from '../../util/route-path';
import { CurrentUserService } from '../../services/current-user/current-user';
import { QuoteOnScreenService } from '../../services/quote-on-screen/quote-on-screen';
import { toErrorCode } from '../error-page/to-error-code';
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

/** The pages without a link to the home page, as the routes write them. The page of a quote looks like the home page. */
const NO_HOME_LINK = [PATHS.home, QUOTE_PATH];

@Component({
  selector: 'app-footer',
  imports: [Icon, MatButton, MatIconButton, RouterLink, RouterLinkActive, UpperCasePipe],
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
})
export class Footer {
  private readonly router = inject(Router);
  private readonly currentUser = inject(CurrentUserService);
  // Loaded only when needed: it is heavy.
  private readonly snackBar = injectAsync(() =>
    import('@angular/material/snack-bar').then((m) => m.MatSnackBar),
  );
  private logoutError?: MatSnackBarRef<TextOnlySnackBar>;
  private readonly quoteOnScreen = inject(QuoteOnScreenService).id;

  protected readonly icons = ICONS;
  protected readonly homeUrl = HOME_URL;
  protected readonly listUrl = LIST_URL;
  /** Its guard opens the login with Google when nobody is logged in. */
  protected readonly adminUrl = ADMIN_URL;
  private readonly inBackOffice = isActive(ADMIN_URL, this.router, { paths: 'subset' });
  /** Only in the back office. On the other pages, the same place keeps the link to it, even for a user. */
  protected readonly canLogOut = computed(() => this.inBackOffice() && this.currentUser.loggedIn());
  protected readonly homeLink = computed(() => {
    // Read to compute again after each navigation: the state of the router is not a signal.
    this.router.lastSuccessfulNavigation();
    return !NO_HOME_LINK.includes(routePath(this.router.routerState.snapshot.root));
  });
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

  protected logOut(): void {
    // The error of the last try. It would stay on the home page if this one works.
    this.logoutError?.dismiss();
    this.currentUser.logOut().subscribe({
      complete: () => this.router.navigateByUrl(HOME_URL),
      error: (error: unknown) => {
        if (toErrorCode(error) === ErrorCode.Unauthenticated) {
          // The session had already ended.
          void this.router.navigateByUrl(HOME_URL);
        } else {
          void this.showLogoutError();
        }
      },
    });
  }

  /** Stays until the user closes it: they must know that they are still logged in. A new message replaces it. */
  private async showLogoutError(): Promise<void> {
    const snackBar = await this.snackBar();
    this.logoutError = snackBar.open(
      $localize`:@@footer.logoutFailed:Impossible de se déconnecter. Réessaie.`,
      $localize`:@@message.close:Fermer`,
      // At the bottom, it would cover the footer.
      { verticalPosition: 'top' },
    );
  }
}
