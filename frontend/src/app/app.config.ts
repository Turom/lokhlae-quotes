import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withNavigationErrorHandler,
  withViewTransitions,
} from '@angular/router';
import { provideApi } from './api';
import { routes } from './app.routes';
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
      withViewTransitions({ skipInitialTransition: true }),
    ),
  ],
};
