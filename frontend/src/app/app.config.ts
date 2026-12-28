import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideApi } from './api';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // The API is on the same address as the pages. The generated default is http://localhost.
    provideApi(''),
    // Route parameters, such as a quote ID, arrive as signal inputs.
    provideRouter(routes, withComponentInputBinding()),
  ],
};
