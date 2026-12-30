import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideApi, QuoteResponse } from '../../api';
import { routes } from '../../app.routes';
import { byTestId } from '../../testing/by-test-id';

const SOUP: QuoteResponse = {
  id: 6,
  content: 'Une soupe est une boisson.',
  author: null,
  postedAt: '2021-08-17T15:26:00Z',
};

const DUCK: QuoteResponse = {
  id: 7,
  content: "Personne ne m'avait prévenu pour le canard.",
  author: 'Camille',
  postedAt: '2022-04-01T09:41:00Z',
};

describe('Home, from a link to a quote', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideApi(''),
        provideHttpClientTesting(),
        provideRouter(routes, withComponentInputBinding()),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/quotes/6');
    TestBed.tick();
  });

  afterEach(() => http.verify());

  it('shows the quote of the URL', async () => {
    http.expectOne('/api/v1/quotes/6').flush(SOUP);
    await harness.fixture.whenStable();

    expect(byTestId('quote-content')?.textContent).toBe(SOUP.content);
  });

  it('shows only the error page when the quote does not exist', async () => {
    http
      .expectOne('/api/v1/quotes/6')
      .flush({ code: 'QUOTE_NOT_FOUND' }, { status: 404, statusText: 'Not Found' });
    await harness.fixture.whenStable();

    expect(byTestId('error-message')).not.toBeNull();
    expect(byTestId('another-quote')).toBeNull();
  });

  it('opens the home page with another quote, and keeps the same button and the old quote until then', async () => {
    http.expectOne('/api/v1/quotes/6').flush(SOUP);
    await harness.fixture.whenStable();
    const button = byTestId('another-quote');

    button?.click();
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/'));
    TestBed.tick();
    const request = http.expectOne('/api/v1/quotes/random?except=6');
    expect(byTestId('another-quote')).toBe(button);
    expect(byTestId('quote-content')?.textContent).toBe(SOUP.content);

    request.flush(DUCK);
    await harness.fixture.whenStable();
    expect(byTestId('quote-content')?.textContent).toBe(DUCK.content);
  });
});
