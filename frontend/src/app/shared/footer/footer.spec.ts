import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideApi } from '../../api';
import { routes } from '../../app.routes';
import { CurrentUserService } from '../../services/current-user/current-user';
import { LoginService } from '../../services/login/login';
import { QuoteOnScreenService } from '../../services/quote-on-screen/quote-on-screen';
import { byTestId } from '../../testing/by-test-id';
import { Footer } from './footer';

@Component({ template: '' })
class EmptyPage {}

describe('Footer', () => {
  async function openQuote(locale: string): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_ID, useValue: locale },
        provideRouter([{ path: 'quotes/:quoteId', component: EmptyPage }]),
      ],
    });
    const fixture = TestBed.createComponent(Footer);
    await TestBed.inject(Router).navigateByUrl('/quotes/6');
    await fixture.whenStable();
  }

  it('links a French page to the same page in English', async () => {
    await openQuote('fr');
    const link = byTestId('other-language');

    expect(link?.getAttribute('hreflang')).toBe('en');
    // The link only shows two letters. Screen readers read the whole name.
    expect(link?.getAttribute('aria-label')).toBe('English');
    expect(link?.getAttribute('href')).toBe('/en/quotes/6');
  });

  it('links an English page to the same page in French', async () => {
    await openQuote('en');
    const link = byTestId('other-language');

    expect(link?.getAttribute('hreflang')).toBe('fr');
    expect(link?.getAttribute('href')).toBe('/quotes/6');
  });

  it('links the home page to the quote on screen', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: LOCALE_ID, useValue: 'fr' }, provideRouter([])],
    });
    const fixture = TestBed.createComponent(Footer);
    await fixture.whenStable();
    const link = byTestId('other-language');
    expect(link?.getAttribute('href')).toBe('/en/');

    TestBed.inject(QuoteOnScreenService).set(7);
    await fixture.whenStable();
    expect(link?.getAttribute('href')).toBe('/en/quotes/7');
  });

  it('links to the back office from every page', async () => {
    await openQuote('fr');

    expect(byTestId('admin-link')?.getAttribute('href')).toBe('/admin');
  });

  it('links to the help from every page', async () => {
    await openQuote('fr');

    expect(byTestId('help-link')?.getAttribute('href')).toBe('/help');
  });

  it('marks the link to the list only on the list', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'quotes', component: EmptyPage },
          { path: 'quotes/:quoteId', component: EmptyPage },
        ]),
      ],
    });
    const fixture = TestBed.createComponent(Footer);
    const router = TestBed.inject(Router);
    const link = byTestId('list-link');

    await router.navigateByUrl('/quotes');
    await fixture.whenStable();
    expect(link?.getAttribute('aria-current')).toBe('page');

    await router.navigateByUrl('/quotes/6');
    await fixture.whenStable();
    expect(link?.getAttribute('aria-current')).toBeNull();
  });

  describe('the link to the home page', () => {
    async function open(url: string): Promise<void> {
      TestBed.configureTestingModule({
        providers: [
          provideApi(''),
          provideHttpClientTesting(),
          // The real routes, because the footer reads them. Without the login, which leaves the page.
          provideRouter(routes),
          { provide: LoginService, useValue: { start: vi.fn() } },
        ],
      });
      const fixture = TestBed.createComponent(Footer);
      const opened = TestBed.inject(Router).navigateByUrl(url);
      if (url.startsWith('/admin')) {
        const request = await vi.waitFor(() =>
          TestBed.inject(HttpTestingController).expectOne('/api/v1/auth/me'),
        );
        request.flush({ name: 'Mémé' });
      }
      expect(await opened).toBe(true);
      await fixture.whenStable();
    }

    it.each([
      '/quotes',
      '/admin',
      '/admin/quotes',
      '/admin/quotes/6',
      '/login-error?code=X',
      '/help',
    ])('is on %s', async (url) => {
      await open(url);

      expect(byTestId('home-link')?.getAttribute('href')).toBe('/');
    });

    it.each(['/', '/quotes/6'])('is not on %s', async (url) => {
      await open(url);

      expect(byTestId('home-link')).toBeNull();
    });
  });

  describe('the logout', () => {
    let fixture: ComponentFixture<Footer>;
    let http: HttpTestingController;
    let router: Router;

    beforeEach(async () => {
      TestBed.configureTestingModule({
        providers: [
          provideApi(''),
          provideHttpClientTesting(),
          provideRouter([
            { path: '', component: EmptyPage },
            { path: 'quotes', component: EmptyPage },
            { path: 'admin', component: EmptyPage },
            { path: 'admin/quotes', component: EmptyPage },
          ]),
        ],
      });
      fixture = TestBed.createComponent(Footer);
      http = TestBed.inject(HttpTestingController);
      router = TestBed.inject(Router);

      await router.navigateByUrl('/admin');
      // What the guard of the back office does.
      TestBed.inject(CurrentUserService).refresh().subscribe();
      http.expectOne('/api/v1/auth/me').flush({ name: 'Mémé' });
      await fixture.whenStable();
    });

    afterEach(() => http.verify());

    function messages(): Element[] {
      return [...document.querySelectorAll('mat-snack-bar-container')];
    }

    function answerLogout(status: number, code: string): void {
      http.expectOne('/api/v1/auth/logout').flush({ code }, { status, statusText: 'Error' });
    }

    it('replaces the link to the back office on all its pages, for a user', async () => {
      expect(byTestId('logout')).not.toBeNull();
      expect(byTestId('admin-link')).toBeNull();

      await router.navigateByUrl('/admin/quotes');
      await fixture.whenStable();
      expect(byTestId('logout')).not.toBeNull();
    });

    it('leaves the link to the back office on the other pages', async () => {
      await router.navigateByUrl('/quotes');
      await fixture.whenStable();

      expect(byTestId('logout')).toBeNull();
      expect(byTestId('admin-link')).not.toBeNull();
    });

    it('opens the home page', async () => {
      byTestId('logout')?.click();
      http.expectOne({ method: 'POST', url: '/api/v1/auth/logout' }).flush(null);

      await vi.waitFor(() => expect(router.url).toBe('/'));
      await fixture.whenStable();
      expect(byTestId('logout')).toBeNull();
      expect(TestBed.inject(CurrentUserService).loggedIn()).toBe(false);
    });

    it('opens the home page too when the session had already ended', async () => {
      byTestId('logout')?.click();
      answerLogout(401, 'UNAUTHENTICATED');

      await vi.waitFor(() => expect(router.url).toBe('/'));
    });

    it('stays on the page when the server fails', async () => {
      byTestId('logout')?.click();
      answerLogout(500, 'INTERNAL_ERROR');

      await vi.waitFor(() => expect(messages()).toHaveLength(1));
      expect(router.url).toBe('/admin');
      expect(byTestId('logout')).not.toBeNull();
    });

    it('shows the error until the user closes it', async () => {
      byTestId('logout')?.click();
      answerLogout(500, 'INTERNAL_ERROR');
      await vi.waitFor(() => expect(messages()).toHaveLength(1));

      messages()[0].querySelector('button')?.click();

      await vi.waitFor(() => expect(messages()).toHaveLength(0));
    });

    it('replaces the first error with the second one', async () => {
      byTestId('logout')?.click();
      answerLogout(500, 'INTERNAL_ERROR');
      await vi.waitFor(() => expect(messages()).toHaveLength(1));
      const [first] = messages();

      byTestId('logout')?.click();
      answerLogout(500, 'INTERNAL_ERROR');

      await vi.waitFor(() => {
        expect(messages()).toHaveLength(1);
        expect(messages()[0]).not.toBe(first);
      });
    });

    it('removes the error when the next try works', async () => {
      byTestId('logout')?.click();
      answerLogout(500, 'INTERNAL_ERROR');
      await vi.waitFor(() => expect(messages()).toHaveLength(1));

      byTestId('logout')?.click();
      http.expectOne('/api/v1/auth/logout').flush(null);

      await vi.waitFor(() => expect(router.url).toBe('/'));
      await vi.waitFor(() => expect(messages()).toHaveLength(0));
    });
  });
});
