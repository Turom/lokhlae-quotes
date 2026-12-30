import { ApplicationConfig, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withNavigationErrorHandler,
  withViewTransitions,
} from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { provideApi } from './api';
import { routes } from './app.routes';
import { noFadeOnSamePage } from './util/no-fade-on-same-page';
import { reloadOnNavigationError } from './util/reload-on-navigation-error';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // The API is on the same address as the pages. The generated default is http://localhost.
    provideApi(''),
    // Route parameters, such as a quote ID, arrive as signal inputs.
    provideRouter(
      routes,
      withComponentInputBinding(),
      withNavigationErrorHandler(reloadOnNavigationError),
      // Fades from one page to the next.
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: noFadeOnSamePage,
      }),
    ),
    // Keeps the files of the site on the device, and never the answers of the API: see ngsw-config.json.
    // It starts once the first page is shown, so that it does not slow it down.
    provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode() }),
  ],
};
