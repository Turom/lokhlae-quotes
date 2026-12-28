import { BreakpointObserver, Breakpoints, BreakpointState } from '@angular/cdk/layout';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { ScreenService } from './screen';

describe('ScreenService', () => {
  it('follows the width of the window', () => {
    const phone = new BehaviorSubject<BreakpointState>({ matches: true, breakpoints: {} });
    const observe = vi.fn(() => phone);
    TestBed.configureTestingModule({
      providers: [{ provide: BreakpointObserver, useValue: { observe } }],
    });

    const { wide } = TestBed.inject(ScreenService);
    expect(observe).toHaveBeenCalledWith(Breakpoints.XSmall);
    expect(wide()).toBe(false);

    phone.next({ matches: false, breakpoints: {} });
    expect(wide()).toBe(true);
  });
});
