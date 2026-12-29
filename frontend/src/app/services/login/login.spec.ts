import { DOCUMENT, Injector } from '@angular/core';
import { Router } from '@angular/router';
import { LoginService } from './login';

describe('LoginService', () => {
  function start(navigated: boolean) {
    const location = { assign: vi.fn(), replace: vi.fn() };
    // Only for this service. Angular needs the real document.
    const injector = Injector.create({
      providers: [
        { provide: LoginService },
        { provide: DOCUMENT, useValue: { location } },
        { provide: Router, useValue: { navigated } },
      ],
    });
    injector.get(LoginService).start();
    return location;
  }

  it('opens the login, and "Back" returns to the page the visitor was on', () => {
    const { assign, replace } = start(true);

    expect(assign).toHaveBeenCalledWith('/api/v1/auth/login/google');
    expect(replace).not.toHaveBeenCalled();
  });

  it('leaves no page behind when the visitor opened the back office directly', () => {
    const { assign, replace } = start(false);

    expect(replace).toHaveBeenCalledWith('/api/v1/auth/login/google');
    expect(assign).not.toHaveBeenCalled();
  });
});
