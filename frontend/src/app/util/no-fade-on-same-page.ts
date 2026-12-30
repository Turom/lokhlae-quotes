import { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';

/**
 * No fade when the router keeps the page on screen, such as from a shared quote to a random one.
 * The fade shows a picture of the old page, which would freeze the animation of the button that was just touched.
 */
export function noFadeOnSamePage({ transition, from, to }: ViewTransitionInfo): void {
  if (lastRoute(from).routeConfig === lastRoute(to).routeConfig) {
    transition.skipTransition();
  }
}

function lastRoute(route: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
  return route.firstChild ? lastRoute(route.firstChild) : route;
}
