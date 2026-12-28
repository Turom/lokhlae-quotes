import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideApi, QuoteResponse } from '../../api';
import { QuoteOnScreenService } from '../../services/quote-on-screen/quote-on-screen';
import { byTestId } from '../../testing/by-test-id';
import { Home } from './home';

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

describe('Home', () => {
  let fixture: ComponentFixture<Home>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideApi(''), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Home);
    TestBed.tick();
  });

  afterEach(() => http.verify());

  function click(id: string): void {
    byTestId(id)?.click();
    TestBed.tick();
  }

  it('shows a random quote', async () => {
    http.expectOne('/api/v1/quotes/random').flush(SOUP);
    await fixture.whenStable();

    expect(byTestId('quote-content')?.textContent).toBe(SOUP.content);
  });

  it('asks for a different quote and keeps the current one until it arrives', async () => {
    http.expectOne('/api/v1/quotes/random').flush(SOUP);
    await fixture.whenStable();

    click('another-quote');
    const request = http.expectOne('/api/v1/quotes/random?except=6');
    expect(byTestId('quote-content')?.textContent).toBe(SOUP.content);

    request.flush(DUCK);
    await fixture.whenStable();
    expect(byTestId('quote-content')?.textContent).toBe(DUCK.content);
  });

  it('says which quote is on screen, until the visitor leaves', async () => {
    const { id } = TestBed.inject(QuoteOnScreenService);
    http.expectOne('/api/v1/quotes/random').flush(SOUP);
    await fixture.whenStable();
    expect(id()).toBe(SOUP.id);

    fixture.destroy();
    expect(id()).toBeUndefined();
  });

  it('shows only the error page after an error', async () => {
    http
      .expectOne('/api/v1/quotes/random')
      .flush(null, { status: 500, statusText: 'Internal Server Error' });
    await fixture.whenStable();
    expect(byTestId('quote-content')).toBeNull();
    expect(byTestId('error-message')).not.toBeNull();
    expect(byTestId('another-quote')).toBeNull();
  });

  it('tries again after a temporary error', async () => {
    http
      .expectOne('/api/v1/quotes/random')
      .flush(null, { status: 500, statusText: 'Internal Server Error' });
    await fixture.whenStable();

    click('retry');
    expect(byTestId('error-message')).toBeNull();
    http.expectOne('/api/v1/quotes/random').flush(SOUP);
    await fixture.whenStable();
    expect(byTestId('quote-content')?.textContent).toBe(SOUP.content);
  });
});
