import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { noFadeOnSamePage } from './no-fade-on-same-page';

@Component({ template: '' })
class EmptyPage {}

describe('noFadeOnSamePage', () => {
  it.each([
    { from: '/quotes/6', to: '/quotes/7', skipped: 1 },
    { from: '/quotes/6', to: '/login-error', skipped: 0 },
  ])('skips the fade $skipped times from $from to $to', async ({ from, to, skipped }) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'quotes', children: [{ path: ':quoteId', component: EmptyPage }] },
          { path: 'login-error', component: EmptyPage },
        ]),
      ],
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl(from);
    const old = router.routerState.snapshot.root;
    await router.navigateByUrl(to);
    const skipTransition = vi.fn();

    noFadeOnSamePage({
      transition: { skipTransition } as unknown as ViewTransition,
      from: old,
      to: router.routerState.snapshot.root,
    });

    expect(skipTransition).toHaveBeenCalledTimes(skipped);
  });
});
