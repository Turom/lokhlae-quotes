/** The paths of the pages, as the router reads them. Every link is built from them. */
export const PATHS = {
  home: '',
  list: 'quotes',
  // After the path of the list. People share these links: once the site is online, an old link must keep working.
  quote: ':quoteId',
  // The backend sends the browser to these two after the login. When they change, change SecurityConfig.kt too.
  admin: 'admin',
  loginError: 'login-error',
};

export const HOME_URL = `/${PATHS.home}`;
export const LIST_URL = `/${PATHS.list}`;
export const ADMIN_URL = `/${PATHS.admin}`;
export const LOGIN_ERROR_URL = `/${PATHS.loginError}`;

/** Not a page of this app: the backend sends the browser to Google. The contract does not describe it. */
export const LOGIN_URL = '/api/v1/auth/login/google';

export function quoteUrl(id: number): string {
  return `${LIST_URL}/${PATHS.quote.replace(':quoteId', String(id))}`;
}
