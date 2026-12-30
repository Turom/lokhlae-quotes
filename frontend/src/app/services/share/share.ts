import { Clipboard } from '@angular/cdk/clipboard';
import { Location } from '@angular/common';
import { DOCUMENT, inject, injectAsync, Service } from '@angular/core';

/** Shares a page of the site. */
@Service()
export class ShareService {
  private readonly clipboard = inject(Clipboard);
  private readonly document = inject(DOCUMENT);
  private readonly location = inject(Location);
  // Loaded only when needed: it is heavy, and most devices have a share menu.
  private readonly snackBar = injectAsync(() =>
    import('@angular/material/snack-bar').then((m) => m.MatSnackBar),
  );

  /** Opens the share menu of the device, or copies the link where there is none. */
  async share(path: string): Promise<void> {
    // Location adds the base path, so a link shared from the English site opens in English.
    const url = new URL(this.location.prepareExternalUrl(path), this.document.location.origin).href;
    const navigator = this.document.defaultView?.navigator;

    // TypeScript says that share() always exists, but some browsers don't have it.
    if (!navigator || !('share' in navigator)) {
      await this.copy(url);
      return;
    }

    try {
      await navigator.share({ url });
    } catch (error) {
      // AbortError: the visitor closed the menu.
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        await this.copy(url);
      }
    }
  }

  private async copy(url: string): Promise<void> {
    const copied = this.clipboard.copy(url);
    const snackBar = await this.snackBar();
    // At the bottom, a message would cover the big button of the page.
    if (copied) {
      snackBar.open($localize`:@@share.linkCopied:Lien copié`, undefined, {
        duration: 3000,
        verticalPosition: 'top',
      });
    } else {
      // An error stays until the visitor closes it.
      snackBar.open(
        $localize`:@@share.linkNotCopied:Impossible de copier le lien`,
        $localize`:@@message.close:Fermer`,
        { verticalPosition: 'top' },
      );
    }
  }
}
