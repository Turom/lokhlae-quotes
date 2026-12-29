import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideApi } from '../../../api';
import { routes } from '../../../app.routes';
import { LoginService } from '../../../services/login/login';
import { byTestId } from '../../../testing/by-test-id';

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

  it('shows the name of the user', async () => {
    open('/admin');
    await answerWho('user');
    await harness.fixture.whenStable();

    expect(byTestId('user-name')?.textContent).toContain('Mémé');
    expect(startLogin).not.toHaveBeenCalled();
  });

  it('refuses somebody who is not allowed any more, without returning to Google', async () => {
    open('/admin');
    await answerWho('refused');

    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/login-error?code=FORBIDDEN'));
    expect(startLogin).not.toHaveBeenCalled();
  });

  it('returns to the home page after the logout', async () => {
    open('/admin');
    await answerWho('user');
    await harness.fixture.whenStable();

    byTestId('logout')?.click();
    http.expectOne({ method: 'POST', url: '/api/v1/auth/logout' }).flush(null);

    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/'));
    http.match(() => true);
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
      expect(byTestId('user-name')?.textContent).toContain('Mémé');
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
