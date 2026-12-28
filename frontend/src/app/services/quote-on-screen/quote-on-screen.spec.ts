import { TestBed } from '@angular/core/testing';
import { QuoteOnScreenService } from './quote-on-screen';

describe('QuoteOnScreenService', () => {
  it('has no quote until a page sets one', () => {
    const service = TestBed.inject(QuoteOnScreenService);
    expect(service.id()).toBeUndefined();

    service.set(6);
    expect(service.id()).toBe(6);
  });
});
