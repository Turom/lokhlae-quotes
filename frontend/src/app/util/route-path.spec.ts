import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routePath } from './route-path';

@Component({ template: '' })
class EmptyPage {}

describe('routePath', () => {
  it.each([
    ['/', ''],
    ['/quotes?search=a', 'quotes'],
    ['/quotes/6', 'quotes/:quoteId'],
  ])('gives the path of %s as the routes write it', async (url, path) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', pathMatch: 'full', component: EmptyPage },
          {
            path: 'quotes',
            children: [
              { path: '', component: EmptyPage },
              { path: ':quoteId', component: EmptyPage },
            ],
          },
        ]),
      ],
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);

    expect(routePath(router.routerState.snapshot.root)).toBe(path);
  });
});
