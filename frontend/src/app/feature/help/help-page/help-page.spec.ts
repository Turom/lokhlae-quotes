import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../../app.routes';
import { byTestId } from '../../../testing/by-test-id';

describe('HelpPage', () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    await RouterTestingHarness.create('/help');
  });

  it('opens by its address', () => {
    expect(byTestId('help-title')).not.toBeNull();
  });

  it('has its own title in the tab', () => {
    expect(document.title).toBe('Aide · Loky No Context');
  });

  it('leads to the contact', () => {
    expect(byTestId('contact-link')?.getAttribute('href')).toBe('https://lokhlae.me');
  });
});
