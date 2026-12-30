import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideApi, QuoteResponse } from '../../../api';
import { routes } from '../../../app.routes';
import { allByTestId, byTestId } from '../../../testing/by-test-id';

describe('QuoteListPage', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    // jsdom does not have it.
    Element.prototype.scrollIntoView = vi.fn();
    TestBed.configureTestingModule({
      // The end of the list is near when the test says so, because there is nothing to scroll here.
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        provideApi(''),
        provideHttpClientTesting(),
        provideRouter(routes, withComponentInputBinding()),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/quotes');
    TestBed.tick();
  });

  afterEach(() => http.verify());

  function quote(id: number): QuoteResponse {
    return { id, content: `Quote ${id}`, author: null, postedAt: '2020-01-01T00:00:00Z' };
  }

  /** An empty search and the first part are not in the address. */
  function expectRequest(expected: { search?: string; after?: string } = {}): TestRequest {
    return http.expectOne(({ urlWithParams }) => {
      // The generated service encodes the parameters. URL decodes them, as the backend does.
      const { pathname, searchParams } = new URL(urlWithParams, 'http://localhost');
      return (
        pathname === '/api/v1/quotes' &&
        searchParams.get('search') === (expected.search ?? null) &&
        searchParams.get('after') === (expected.after ?? null)
      );
    });
  }

  /** Returns the request for the part that starts at `after`. */
  async function scrollToEnd(after: string): Promise<TestRequest> {
    const [nearEnd] = await harness.fixture.getDeferBlocks();
    // Not awaited, because it also waits for the answer to the request.
    void nearEnd.render(DeferBlockState.Complete);
    return vi.waitFor(() => expectRequest({ after }));
  }

  function shownQuotes(): (string | null)[] {
    return allByTestId('quote-content').map((element) => element.textContent);
  }

  async function type(text: string): Promise<void> {
    const input = byTestId('search') as HTMLInputElement;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    // Leaving the field ends the delay of the search.
    input.dispatchEvent(new Event('blur'));
    await Promise.resolve();
    TestBed.tick();
  }

  it('shows the first quotes', async () => {
    expectRequest().flush({ quotes: [quote(9), quote(8)], next: null });
    await harness.fixture.whenStable();

    expect(shownQuotes()).toEqual(['Quote 9', 'Quote 8']);
    expect(await harness.fixture.getDeferBlocks()).toHaveLength(0);
  });

  it('adds the next quotes after the first ones', async () => {
    // The date and the ID of the last quote shown.
    const next = '2020-01-01T00:00:00Z_9';
    expectRequest().flush({ quotes: [quote(9)], next });
    await harness.fixture.whenStable();

    const request = await scrollToEnd(next);
    // The first ones stay while the others load.
    expect(shownQuotes()).toEqual(['Quote 9']);
    request.flush({ quotes: [quote(8)], next: null });
    await harness.fixture.whenStable();

    expect(shownQuotes()).toEqual(['Quote 9', 'Quote 8']);
    // One list, not one for each part.
    expect(allByTestId('quotes')).toHaveLength(1);
    expect(await harness.fixture.getDeferBlocks()).toHaveLength(0);
  });

  it('keeps the first quotes when the next ones fail, and tries again', async () => {
    expectRequest().flush({ quotes: [quote(9)], next: 'next' });
    await harness.fixture.whenStable();
    (await scrollToEnd('next')).flush({}, { status: 500, statusText: 'Error' });
    await harness.fixture.whenStable();
    expect(shownQuotes()).toEqual(['Quote 9']);

    byTestId('retry')?.click();
    TestBed.tick();
    expectRequest({ after: 'next' }).flush({ quotes: [quote(8)], next: null });
    await harness.fixture.whenStable();

    expect(shownQuotes()).toEqual(['Quote 9', 'Quote 8']);
  });

  it('returns to the first part for a new search', async () => {
    expectRequest().flush({ quotes: [quote(9)], next: 'next' });
    await harness.fixture.whenStable();
    (await scrollToEnd('next')).flush({ quotes: [quote(8)], next: null });
    await harness.fixture.whenStable();

    await type('chaise');
    expectRequest({ search: 'chaise' }).flush({ quotes: [quote(8)], next: null });
    await harness.fixture.whenStable();

    expect(shownQuotes()).toEqual(['Quote 8']);
  });

  it('has its own title in the tab', () => {
    expectRequest().flush({ quotes: [], next: null });

    const title = byTestId('list-title')?.textContent.trim();
    expect(title).toBeTruthy();
    expect(document.title).toContain(title);
  });

  it('searches at once and leaves the field on Enter', async () => {
    expectRequest().flush({ quotes: [quote(9)], next: null });
    await harness.fixture.whenStable();

    const input = byTestId('search') as HTMLInputElement;
    input.focus();
    input.value = 'chaise';
    input.dispatchEvent(new Event('input'));
    http.expectNone(() => true);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await Promise.resolve();
    TestBed.tick();

    expectRequest({ search: 'chaise' }).flush({ quotes: [], next: null });
    expect(document.activeElement).not.toBe(input);
  });

  it('replaces the quotes with the result of a search', async () => {
    expectRequest().flush({ quotes: [quote(9), quote(8)], next: null });
    await harness.fixture.whenStable();

    await type(' chaise ');
    const request = expectRequest({ search: 'chaise' });
    expect(shownQuotes()).toEqual([]);
    request.flush({ quotes: [quote(8)], next: null });
    await harness.fixture.whenStable();

    expect(shownQuotes()).toEqual(['Quote 8']);
  });

  it('goes from one quote to another with the arrows', async () => {
    expectRequest().flush({ quotes: [quote(9), quote(8)], next: null });
    await harness.fixture.whenStable();
    const [first, second] = allByTestId('share');

    first.focus();
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(second);
  });

  it('says how many quotes there are, also during a search', async () => {
    const label = () => byTestId('search-label')?.textContent;
    expect(label()).not.toMatch(/\d/);

    expectRequest().flush({ quotes: [quote(9)], next: null, total: 57 });
    await harness.fixture.whenStable();
    expect(label()).toContain('57');

    await type('chaise');
    const request = expectRequest({ search: 'chaise' });
    expect(label()).toContain('57');
    request.flush({ quotes: [], next: null, total: 58 });
    await harness.fixture.whenStable();
    expect(label()).toContain('58');
  });

  it('says when nothing matches', async () => {
    expectRequest().flush({ quotes: [], next: null });
    await harness.fixture.whenStable();

    expect(shownQuotes()).toEqual([]);
    expect(byTestId('count')?.classList).not.toContain('cdk-visually-hidden');
  });

  it('shows an error and tries again', async () => {
    expectRequest().flush({}, { status: 500, statusText: 'Error' });
    await harness.fixture.whenStable();
    expect(byTestId('error-message')).not.toBeNull();

    byTestId('retry')?.click();
    TestBed.tick();
    // The button that was clicked has disappeared.
    expect(document.activeElement).toBe(byTestId('quote-list'));
    expectRequest().flush({ quotes: [quote(9)], next: null });
    await harness.fixture.whenStable();

    expect(byTestId('error-message')).toBeNull();
    expect(shownQuotes()).toEqual(['Quote 9']);
  });
});
