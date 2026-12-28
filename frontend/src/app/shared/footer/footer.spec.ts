import { Component, LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { QuoteOnScreenService } from '../../services/quote-on-screen/quote-on-screen';
import { byTestId } from '../../testing/by-test-id';
import { Footer } from './footer';

@Component({ template: '' })
class EmptyPage {}

describe('Footer', () => {
  async function openQuote(locale: string): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        { provide: LOCALE_ID, useValue: locale },
        provideRouter([{ path: 'quotes/:quoteId', component: EmptyPage }]),
      ],
    });
    const fixture = TestBed.createComponent(Footer);
    await TestBed.inject(Router).navigateByUrl('/quotes/6');
    await fixture.whenStable();
  }

  it('links a French page to the same page in English', async () => {
    await openQuote('fr');
    const link = byTestId('other-language');

    expect(link?.getAttribute('hreflang')).toBe('en');
    expect(link?.getAttribute('href')).toBe('/en/quotes/6');
  });

  it('links an English page to the same page in French', async () => {
    await openQuote('en');
    const link = byTestId('other-language');

    expect(link?.getAttribute('hreflang')).toBe('fr');
    expect(link?.getAttribute('href')).toBe('/quotes/6');
  });

  it('links the home page to the quote on screen', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'fr' }] });
    const fixture = TestBed.createComponent(Footer);
    await fixture.whenStable();
    const link = byTestId('other-language');
    expect(link?.getAttribute('href')).toBe('/en/');

    TestBed.inject(QuoteOnScreenService).set(7);
    await fixture.whenStable();
    expect(link?.getAttribute('href')).toBe('/en/quotes/7');
  });
});
