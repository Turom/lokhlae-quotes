import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { byTestId } from '../../testing/by-test-id';
import { TapFill } from './tap-fill';

@Component({
  imports: [TapFill],
  template: `<div appTapFill data-test-id="fill"></div>`,
})
class Host {}

describe('TapFill', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('fills the button for a moment after a click', () => {
    TestBed.createComponent(Host);
    TestBed.tick();
    const isFilled = () => {
      TestBed.tick();
      return byTestId('fill')?.classList.contains('tapped');
    };
    expect(isFilled()).toBe(false);

    byTestId('fill')?.click();
    expect(isFilled()).toBe(true);

    vi.advanceTimersByTime(1000);
    expect(isFilled()).toBe(false);
  });
});
