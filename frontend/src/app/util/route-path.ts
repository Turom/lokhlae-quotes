import { ActivatedRouteSnapshot } from '@angular/router';

/** The path of a page as the routes write it, such as `quotes/:quoteId`, to compare with `PATHS`. Starts at the root route. */
export function routePath(root: ActivatedRouteSnapshot): string {
  const paths: string[] = [];
  for (let current: ActivatedRouteSnapshot | null = root; current; current = current.firstChild) {
    if (current.routeConfig?.path) {
      paths.push(current.routeConfig.path);
    }
  }
  return paths.join('/');
}
