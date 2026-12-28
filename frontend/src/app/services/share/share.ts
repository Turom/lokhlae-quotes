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
  async share(text: string, path: string): Promise<void> {
    // Location adds the base path, so a link shared from the English site opens in English.
    const url = new URL(this.location.prepareExternalUrl(path), this.document.location.origin).href;
    const navigator = this.document.defaultView?.navigator;

    // TypeScript says that share() always exists, but some browsers don't have it.
    if (!navigator || !('share' in navigator)) {
      await this.copy(url);
      return;
    }

    try {
      await navigator.share({ text, url });
    } catch (error) {
      // AbortError: the visitor closed the menu.
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        await this.copy(url);
      }
    }
  }

  private async copy(url: string): Promise<void> {
    const message = this.clipboard.copy(url)
      ? $localize`:@@share.linkCopied:Lien copié`
      : $localize`:@@share.linkNotCopied:Impossible de copier le lien`;
    const snackBar = await this.snackBar();
    snackBar.open(message, undefined, {
      duration: 3000,
      // At the bottom, it would cover the big button of the page.
      verticalPosition: 'top',
    });
  }
}
