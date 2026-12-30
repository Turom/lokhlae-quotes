import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideApi, QuoteResponse } from '../../../api';
import { byTestId } from '../../../testing/by-test-id';
import { typeIn } from '../../../testing/type-in';
import { QuoteEditPage } from './quote-edit-page';

const SOUP: QuoteResponse = {
  id: 6,
  content: 'Une soupe\nest une boisson.',
  author: null,
  postedAt: '2021-08-17T15:26:42Z',
};

describe('QuoteEditPage', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideApi(''),
        provideHttpClientTesting(),
        // Without the guard, which has its own tests.
        provideRouter(
          [
            { path: 'admin/quotes', children: [] },
            { path: 'admin/quotes/:quoteId', component: QuoteEditPage },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/admin/quotes/6');
    TestBed.tick();
  });

  afterEach(() => http.verify());

  async function show(quote: QuoteResponse): Promise<void> {
    http.expectOne('/api/v1/quotes/6').flush(quote);
    await harness.fixture.whenStable();
  }

  it('marks the link to the list, which this page belongs to', async () => {
    await show(SOUP);

    expect(byTestId('admin-list-link')?.getAttribute('aria-current')).toBe('page');
    expect(byTestId('admin-add-link')?.getAttribute('aria-current')).toBeNull();
  });

  it('saves the changes, keeps the date, and returns to the list', async () => {
    await show(SOUP);
    const field = byTestId('content-field') as HTMLTextAreaElement;
    expect(field.value).toBe(SOUP.content);

    typeIn('content-field', 'Une soupe\nest un plat.');
    byTestId('save')?.click();

    const request = http.expectOne({ method: 'PUT', url: '/api/v1/quotes/6' });
    expect(request.request.body.content).toBe('Une soupe\nest un plat.');
    // The field has no seconds: sending its date would move the quote in the list.
    expect(request.request.body.postedAt).toBeUndefined();
    request.flush(SOUP);
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/admin/quotes'));
  });

  it('sends the date that the user chose', async () => {
    await show(SOUP);
    typeIn('date-field', '2020-05-04T12:30');
    byTestId('save')?.click();

    const request = http.expectOne({ method: 'PUT', url: '/api/v1/quotes/6' });
    // Typed in the time zone of the user.
    expect(request.request.body.postedAt).toBe(new Date(2020, 4, 4, 12, 30).toISOString());
  });

  it.each(['', '2999-01-01T00:00'])('refuses the date "%s"', async (date) => {
    await show(SOUP);
    typeIn('date-field', date);
    byTestId('save')?.click();
    await harness.fixture.whenStable();

    expect(byTestId('date-error')).not.toBeNull();
    http.expectNone({ method: 'PUT' });
  });

  it('says when the quote does not exist any more', async () => {
    http
      .expectOne('/api/v1/quotes/6')
      .flush({ code: 'QUOTE_NOT_FOUND' }, { status: 404, statusText: 'Not Found' });
    await harness.fixture.whenStable();

    expect(byTestId('error-message')).not.toBeNull();
    expect(byTestId('content-field')).toBeNull();
  });
});
