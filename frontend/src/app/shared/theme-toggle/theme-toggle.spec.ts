import { ComponentFixture, TestBed } from '@angular/core/testing';
import { byTestId } from '../../testing/by-test-id';
import { ThemeToggle } from './theme-toggle';

describe('ThemeToggle', () => {
  let fixture: ComponentFixture<ThemeToggle>;

  beforeEach(() => localStorage.clear());

  async function open(): Promise<void> {
    fixture = TestBed.createComponent(ThemeToggle);
    await fixture.whenStable();
  }

  async function click(): Promise<void> {
    byTestId('theme-toggle')?.click();
    await fixture.whenStable();
  }

  function isPressed(): string | null | undefined {
    return byTestId('theme-toggle')?.getAttribute('aria-pressed');
  }

  function colorScheme(): string {
    return document.documentElement.style.colorScheme;
  }

  it('is dark by default', async () => {
    await open();

    expect(isPressed()).toBe('true');
    expect(colorScheme()).toBe('dark');
  });

  it('changes the theme and saves it', async () => {
    await open();

    await click();
    expect(isPressed()).toBe('false');
    expect(colorScheme()).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');

    await click();
    expect(isPressed()).toBe('true');
    expect(colorScheme()).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
  });
});
