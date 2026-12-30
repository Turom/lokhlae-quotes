import { APP_BASE_HREF, DOCUMENT, Location } from '@angular/common';
import { Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationError, Router } from '@angular/router';
import { reloadOnNavigationError } from './reload-on-navigation-error';

describe('reloadOnNavigationError', () => {
  function fail(navigated: boolean) {
    TestBed.configureTestingModule({ providers: [{ provide: APP_BASE_HREF, useValue: '/en/' }] });
    const assign = vi.fn();
    // Only for this function. Angular needs the real document.
    const injector = Injector.create({
      providers: [
        { provide: DOCUMENT, useValue: { location: { assign } } },
        { provide: Router, useValue: { navigated } },
        { provide: Location, useValue: TestBed.inject(Location) },
      ],
    });
    const error = new NavigationError(2, '/quotes/6', new TypeError('Failed to fetch'));
    runInInjectionContext(injector, () => reloadOnNavigationError(error));
    return assign;
  }

  it('loads the page again, in the current language', () => {
    expect(fail(true)).toHaveBeenCalledWith('/en/quotes/6');
  });

  it('does not reload forever when the first page fails', () => {
    expect(fail(false)).not.toHaveBeenCalled();
  });
});
