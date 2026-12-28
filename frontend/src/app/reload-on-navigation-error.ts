import { DOCUMENT, Location } from '@angular/common';
import { inject } from '@angular/core';
import { NavigationError, Router } from '@angular/router';

/**
 * Loads the page with the browser when the router cannot open it. This happens in a tab opened before a new
 * version of the site: the names of the files changed, and the old ones no longer exist.
 */
export function reloadOnNavigationError({ url }: NavigationError): void {
  // Not for the first page, which would fail and reload forever.
  if (inject(Router).navigated) {
    inject(DOCUMENT).location.assign(inject(Location).prepareExternalUrl(url));
  }
}
