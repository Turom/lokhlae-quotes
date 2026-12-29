import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../../app.routes';
import { byTestId } from '../../../testing/by-test-id';

describe('LoginErrorPage', () => {
  async function open(url: string): Promise<void> {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding())],
    });
    const harness = await RouterTestingHarness.create(url);
    await harness.fixture.whenStable();
  }

  it('refuses an account that may not use the back office', async () => {
    await open('/login-error?code=FORBIDDEN');

    expect(byTestId('login-refused')).not.toBeNull();
    expect(byTestId('login-failed')).toBeNull();
  });

  it.each(['/login-error?code=UNAUTHENTICATED', '/login-error'])(
    'says that the login failed on %s',
    async (url) => {
      await open(url);

      expect(byTestId('login-failed')).not.toBeNull();
      expect(byTestId('login-refused')).toBeNull();
    },
  );

  it('leads back to the quotes, or to another login', async () => {
    await open('/login-error?code=FORBIDDEN');

    expect(byTestId('back-to-quotes')?.getAttribute('href')).toBe('/');
    expect(byTestId('login')?.getAttribute('href')).toBe('/api/v1/auth/login/google');
  });
});
