import { UrlMatcher } from '@angular/router';

/** The paths of the pages, as the router reads them. Every link is built from them. */
export const PATHS = {
  home: '',
  list: 'quotes',
  // The backend sends the browser to these two after the login. When they change, change SecurityConfig.kt too.
  admin: 'admin',
  // After the path of the back office.
  adminList: 'quotes',
  adminQuote: 'quotes/:quoteId',
  loginError: 'login-error',
  help: 'help',
};

export const HOME_URL = `/${PATHS.home}`;
export const LIST_URL = `/${PATHS.list}`;
export const ADMIN_URL = `/${PATHS.admin}`;
export const ADMIN_LIST_URL = `${ADMIN_URL}/${PATHS.adminList}`;
export const LOGIN_ERROR_URL = `/${PATHS.loginError}`;
export const HELP_URL = `/${PATHS.help}`;

/** Not a page of this app: the backend sends the browser to Google. The contract does not describe it. */
export const LOGIN_URL = '/api/v1/auth/login/google';

/** People share these links: an old one must keep working. */
export function quoteUrl(id: number): string {
  return `${LIST_URL}/${id}`;
}

/** Recognises the home page, and the page of a quote with its `quoteId`. See `quoteUrl`. */
export const homeOrQuote: UrlMatcher = (segments) => {
  if (segments.length === 0) {
    return { consumed: segments };
  }
  const [list, quoteId] = segments;
  return segments.length === 2 && list.path === PATHS.list
    ? { consumed: segments, posParams: { quoteId } }
    : null;
};

/** The page of the back office that edits this quote. */
export function adminQuoteUrl(id: number): string {
  return `${ADMIN_URL}/${PATHS.adminQuote.replace(':quoteId', String(id))}`;
}
