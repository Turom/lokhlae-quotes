import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideApi } from '../../../api';
import { routes } from '../../../app.routes';
import { LoginService } from '../../../services/login/login';
import { byTestId } from '../../../testing/by-test-id';
import { typeIn } from '../../../testing/type-in';

// The real routes, so the guard is tested too.
describe('AdminPage', () => {
  const startLogin = vi.fn();
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    startLogin.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideApi(''),
        provideHttpClientTesting(),
        provideRouter(routes, withComponentInputBinding()),
        // The real one leaves the page.
        { provide: LoginService, useValue: { start: startLogin } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  /** The guard asks who is logged in, and the page uses its answer. Only after an error, the page asks again. */
  async function answerWho(answer: 'user' | 'nobody' | 'refused' | 'no answer'): Promise<void> {
    const request = await vi.waitFor(() => {
      TestBed.tick();
      return http.expectOne('/api/v1/auth/me');
    });
    switch (answer) {
      case 'user':
        request.flush({ name: 'Mémé' });
        break;
      case 'nobody':
        request.flush({ code: 'UNAUTHENTICATED' }, { status: 401, statusText: 'Unauthorized' });
        break;
      case 'refused':
        request.flush({ code: 'FORBIDDEN' }, { status: 403, statusText: 'Forbidden' });
        break;
      case 'no answer':
        request.error(new ProgressEvent('error'));
    }
  }

  function open(url: string): void {
    void harness.navigateByUrl(url);
  }

  it('opens the login with Google when nobody is logged in', async () => {
    open('/admin');
    await answerWho('nobody');

    expect(startLogin).toHaveBeenCalledOnce();
    expect(byTestId('admin-title')).toBeNull();
  });

  it.each(['/', '/quotes'])('asks nothing about the login on %s', async (url) => {
    await harness.navigateByUrl(url);
    TestBed.tick();

    const calls = http.match(() => true).map(({ request }) => request.url);
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.filter((call) => call.includes('/auth/'))).toEqual([]);
  });

  it('shows the form to a user', async () => {
    open('/admin');
    await answerWho('user');
    await harness.fixture.whenStable();

    expect(byTestId('content-field')).not.toBeNull();
    expect(TestBed.inject(Title).getTitle()).toMatch(/^Admin · /);
    expect(startLogin).not.toHaveBeenCalled();
  });

  describe('the form of a new quote', () => {
    beforeEach(async () => {
      open('/admin');
      await answerWho('user');
      await harness.fixture.whenStable();
    });

    function content(): string {
      return (byTestId('content-field') as HTMLTextAreaElement).value;
    }

    it('sends the lines as they were typed, then is empty again', async () => {
      typeIn('content-field', '— Tu fais quoi ?\n— Rien.\n\n— Encore ?');
      typeIn('author-field', 'Mémé');
      byTestId('save')?.click();

      const request = http.expectOne({ method: 'POST', url: '/api/v1/quotes' });
      // Without a date: the backend takes the current time.
      expect(request.request.body).toEqual({
        content: '— Tu fais quoi ?\n— Rien.\n\n— Encore ?',
        author: 'Mémé',
      });
      // The page is always drawn with the text before the server answers.
      TestBed.tick();
      request.flush({ id: 1, content: '', author: null, postedAt: '2026-01-01T00:00:00Z' });

      await vi.waitFor(() => {
        TestBed.tick();
        expect(content()).toBe('');
      });
      await harness.fixture.whenStable();
      expect(byTestId('content-error')).toBeNull();
    });

    it('sends nothing without a text', async () => {
      typeIn('content-field', ' \n ');
      byTestId('save')?.click();
      await harness.fixture.whenStable();

      expect(byTestId('content-error')).not.toBeNull();
      http.expectNone({ method: 'POST' });
    });

    it('sends the quote only once after two quick taps', () => {
      typeIn('content-field', 'Une soupe est une boisson.');
      byTestId('save')?.click();
      byTestId('save')?.click();

      http.expectOne({ method: 'POST', url: '/api/v1/quotes' });
    });

    it('keeps the text when the session has ended', async () => {
      typeIn('content-field', 'Une soupe est une boisson.');
      byTestId('save')?.click();
      http
        .expectOne({ method: 'POST', url: '/api/v1/quotes' })
        .flush({ code: 'UNAUTHENTICATED' }, { status: 401, statusText: 'Unauthorized' });

      await vi.waitFor(() => {
        TestBed.tick();
        expect(byTestId('action-error')).not.toBeNull();
      });
      expect(content()).toBe('Une soupe est une boisson.');
      expect(startLogin).not.toHaveBeenCalled();
    });

    it('keeps the text while the user looks at the list', async () => {
      typeIn('content-field', 'Une soupe est une boisson.');
      open('/admin/quotes');
      await answerWho('user');
      await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/admin/quotes'));
      expect(TestBed.inject(Title).getTitle()).toMatch(/^Admin · /);
      TestBed.tick();
      http.match(() => true);

      open('/admin');
      await answerWho('user');
      await vi.waitFor(() => {
        TestBed.tick();
        expect(content()).toBe('Une soupe est une boisson.');
      });
    });
  });

  it('refuses somebody who is not allowed any more, without returning to Google', async () => {
    open('/admin');
    await answerWho('refused');

    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/login-error?code=FORBIDDEN'));
    expect(startLogin).not.toHaveBeenCalled();
  });

  it('shows the error page when the server does not answer', async () => {
    open('/admin');
    await answerWho('no answer');
    await answerWho('no answer');
    await harness.fixture.whenStable();

    expect(byTestId('error-message')).not.toBeNull();
    expect(startLogin).not.toHaveBeenCalled();
  });

  it('shows the page when the server answers again', async () => {
    open('/admin');
    await answerWho('no answer');
    await answerWho('no answer');
    await harness.fixture.whenStable();

    byTestId('retry')?.click();
    await answerWho('user');

    await vi.waitFor(() => {
      TestBed.tick();
      expect(byTestId('content-field')).not.toBeNull();
    });
    expect(byTestId('error-message')).toBeNull();
  });

  it('opens the login when the session has ended before another try', async () => {
    open('/admin');
    await answerWho('no answer');
    await answerWho('no answer');
    await harness.fixture.whenStable();

    byTestId('retry')?.click();
    await answerWho('nobody');

    expect(startLogin).toHaveBeenCalledOnce();
  });
});
