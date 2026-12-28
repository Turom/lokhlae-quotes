/** The paths of the pages, as the router reads them. Every link is built from them. */
export const PATHS = {
  home: '',
  list: 'quotes',
  // People share these links: once the site is online, an old link must keep working.
  quote: 'quotes/:quoteId',
};

export const HOME_URL = `/${PATHS.home}`;
export const LIST_URL = `/${PATHS.list}`;

export function quoteUrl(id: number): string {
  return `/${PATHS.quote.replace(':quoteId', String(id))}`;
}
