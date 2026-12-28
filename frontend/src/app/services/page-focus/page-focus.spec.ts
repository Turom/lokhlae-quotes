import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { App } from '../../app';
import { routes } from '../../app.routes';
import { byTestId } from '../../testing/by-test-id';

describe('PageFocusService', () => {
  function open(): Router {
    TestBed.configureTestingModule({
      providers: [provideHttpClientTesting(), provideRouter(routes, withComponentInputBinding())],
    });
    TestBed.createComponent(App);
    return TestBed.inject(Router);
  }

  it('focuses the element that each page chose, except on the first page', async () => {
    const router = open();

    await router.navigateByUrl('/quotes/6');
    TestBed.tick();
    expect(document.activeElement).toBe(document.body);

    await router.navigateByUrl('/');
    TestBed.tick();
    expect(document.activeElement).toBe(byTestId('another-quote'));

    await router.navigateByUrl('/quotes/6');
    TestBed.tick();
    expect(document.activeElement).toBe(byTestId('quote-title'));
  });

  it('leaves the focus alone when only the parameters change', async () => {
    const router = open();
    await router.navigateByUrl('/');
    TestBed.tick();

    await router.navigateByUrl('/?search=soupe');
    TestBed.tick();
    expect(document.activeElement).toBe(document.body);

    await router.navigateByUrl('/quotes/6');
    TestBed.tick();
    expect(document.activeElement).toBe(byTestId('quote-title'));
  });
});
