import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';
import { byTestId } from './testing/by-test-id';

describe('App', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [provideHttpClientTesting(), provideRouter(routes)],
    }),
  );

  it('links the brand to the home page', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    expect(byTestId('brand')?.getAttribute('href')).toBe('/');
  });

  it('shows the home page at the root of the site', async () => {
    await RouterTestingHarness.create('/');

    expect(byTestId('home-title')).not.toBeNull();
  });
});
