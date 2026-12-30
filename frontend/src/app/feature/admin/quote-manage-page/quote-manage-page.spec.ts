import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogState } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { provideApi, QuoteResponse } from '../../../api';
import { BackOfficeStateService } from '../../../services/back-office-state/back-office-state';
import { allByTestId, byTestId } from '../../../testing/by-test-id';
import { QuoteManagePage } from './quote-manage-page';

describe('QuoteManagePage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    // jsdom does not have it.
    Element.prototype.scrollIntoView = vi.fn();
    TestBed.configureTestingModule({
      providers: [provideApi(''), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function quote(id: number): QuoteResponse {
    return { id, content: `Quote ${id}`, author: null, postedAt: '2020-01-01T00:00:00Z' };
  }

  function shownQuotes(): (string | null)[] {
    return allByTestId('row-content').map((element) => element.textContent);
  }

  async function show(): Promise<ComponentFixture<QuoteManagePage>> {
    const fixture = TestBed.createComponent(QuoteManagePage);
    TestBed.tick();
    http.expectOne('/api/v1/quotes').flush({ quotes: [quote(9), quote(8)], next: null, total: 57 });
    await fixture.whenStable();
    return fixture;
  }

  /** Taps the button of the first quote, then the one that confirms. */
  async function deleteFirst(fixture: ComponentFixture<QuoteManagePage>): Promise<TestRequest> {
    allByTestId('delete-quote')[0].click();
    await fixture.whenStable();
    byTestId('confirm-delete')?.click();
    return http.expectOne({ method: 'DELETE', url: '/api/v1/quotes/9' });
  }

  it('opens the edit page of a quote', async () => {
    await show();

    expect(shownQuotes()).toEqual(['Quote 9', 'Quote 8']);
    expect(allByTestId('edit-quote')[0].getAttribute('href')).toBe('/admin/quotes/9');
  });

  it('still has the last search when the user returns', () => {
    TestBed.inject(BackOfficeStateService).search.set('chaise');
    TestBed.createComponent(QuoteManagePage);
    TestBed.tick();

    http.expectOne('/api/v1/quotes?search=chaise');
    expect((byTestId('search') as HTMLInputElement).value).toBe('chaise');
  });

  it('deletes nothing before the user confirms', async () => {
    const fixture = await show();
    allByTestId('delete-quote')[0].click();
    await fixture.whenStable();
    expect(byTestId('quote-to-delete')?.textContent).toBe('Quote 9');

    byTestId('cancel-delete')?.click();
    await fixture.whenStable();

    http.expectNone({ method: 'DELETE' });
    expect(shownQuotes()).toEqual(['Quote 9', 'Quote 8']);
  });

  it('reads the quote to delete to screen readers', async () => {
    const fixture = await show();
    allByTestId('delete-quote')[0].click();
    await fixture.whenStable();

    const content = byTestId('quote-to-delete');
    const dialog = content?.closest('[role="alertdialog"]');
    expect(content?.id).toBeTruthy();
    expect(dialog?.getAttribute('aria-describedby')).toBe(content?.id);
  });

  it('moves the focus to the quote beside, then to the empty list', async () => {
    const fixture = await show();
    (await deleteFirst(fixture)).flush(null);
    await vi.waitFor(() => {
      TestBed.tick();
      expect(shownQuotes()).toEqual(['Quote 8']);
      expect(document.activeElement).toBe(byTestId('edit-quote'));
    });

    byTestId('delete-quote')?.click();
    await fixture.whenStable();
    byTestId('confirm-delete')?.click();
    http.expectOne({ method: 'DELETE', url: '/api/v1/quotes/8' }).flush(null);
    await vi.waitFor(() => {
      TestBed.tick();
      expect(document.activeElement).toBe(byTestId('quote-list'));
    });
  });

  it('counts one quote less after a delete', async () => {
    const fixture = await show();
    expect(byTestId('search-label')?.textContent).toContain('57');

    (await deleteFirst(fixture)).flush(null);
    await vi.waitFor(() => {
      TestBed.tick();
      expect(byTestId('search-label')?.textContent).toContain('56');
    });
  });

  it('goes from one quote to another with the arrows', async () => {
    await show();
    const [first, second] = allByTestId('edit-quote');
    function press(key: string): KeyboardEvent {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      document.activeElement?.dispatchEvent(event);
      return event;
    }

    first.focus();
    expect(press('ArrowDown').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(second);
    // At the end, the page scrolls.
    expect(press('ArrowDown').defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(second);

    // Also from the delete button.
    allByTestId('delete-quote')[1].focus();
    press('ArrowUp');
    expect(document.activeElement).toBe(first);
  });

  it('says when the only result of a search is deleted', async () => {
    const fixture = await show();
    (await deleteFirst(fixture)).flush(null);
    await vi.waitFor(() => {
      TestBed.tick();
      expect(shownQuotes()).toEqual(['Quote 8']);
    });
    expect(byTestId('quotes')?.children).toHaveLength(1);

    byTestId('delete-quote')?.click();
    await fixture.whenStable();
    byTestId('confirm-delete')?.click();
    http.expectOne({ method: 'DELETE', url: '/api/v1/quotes/8' }).flush(null);
    await vi.waitFor(() => {
      TestBed.tick();
      expect(byTestId('quotes')).toBeNull();
      expect(byTestId('count')?.classList).not.toContain('cdk-visually-hidden');
    });
  });

  it.each([
    ['deleted', undefined],
    ['already deleted by the other user', 404],
  ])('removes a quote that is %s from the list', async (_, status) => {
    const fixture = await show();
    const request = await deleteFirst(fixture);
    if (status) {
      request.flush({ code: 'QUOTE_NOT_FOUND' }, { status, statusText: 'Not Found' });
    } else {
      request.flush(null);
    }

    await vi.waitFor(() => {
      TestBed.tick();
      expect(shownQuotes()).toEqual(['Quote 8']);
    });
  });

  it('stays open until the server answers', async () => {
    const fixture = await show();
    const request = await deleteFirst(fixture);
    TestBed.tick();

    byTestId('cancel-delete')?.click();
    // The CDK still reads the old keyCode.
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }),
    );
    // Not the page: a dialog that closes is still there during its animation.
    expect(TestBed.inject(MatDialog).openDialogs[0].getState()).toBe(MatDialogState.OPEN);

    request.flush(null);
    await vi.waitFor(() => {
      TestBed.tick();
      expect(shownQuotes()).toEqual(['Quote 8']);
    });
  });

  it('keeps the quote and says why when it cannot be deleted', async () => {
    const fixture = await show();
    (await deleteFirst(fixture)).error(new ProgressEvent('error'));

    await vi.waitFor(() => {
      TestBed.tick();
      expect(byTestId('action-error')).not.toBeNull();
    });
    expect(shownQuotes()).toEqual(['Quote 9', 'Quote 8']);
  });
});
