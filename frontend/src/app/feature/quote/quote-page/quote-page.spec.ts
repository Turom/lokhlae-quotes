import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideApi } from '../../../api';
import { routes } from '../../../app.routes';
import { byTestId } from '../../../testing/by-test-id';

describe('QuotePage', () => {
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
    http.expectOne('/api/v1/quotes/6').flush({
      id: 6,
      content: 'Une soupe est une boisson.',
      author: null,
      postedAt: '2021-08-17T15:26:00Z',
    });
    await harness.fixture.whenStable();

    expect(byTestId('quote-content')?.textContent).toBe('Une soupe est une boisson.');
  });

  it('shows only the error page when the quote does not exist', async () => {
    http
      .expectOne('/api/v1/quotes/6')
      .flush({ code: 'QUOTE_NOT_FOUND' }, { status: 404, statusText: 'Not Found' });
    await harness.fixture.whenStable();

    expect(byTestId('error-message')).not.toBeNull();
    expect(byTestId('another-quote')).toBeNull();
  });
});
