import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme';

describe('ThemeService', () => {
  beforeEach(() => localStorage.clear());

  function open(): ThemeService {
    const service = TestBed.inject(ThemeService);
    TestBed.tick();
    return service;
  }

  function colorScheme(): string {
    return document.documentElement.style.colorScheme;
  }

  it('is dark by default', () => {
    expect(open().theme()).toBe('dark');
    expect(colorScheme()).toBe('dark');
  });

  it('uses the saved theme', () => {
    localStorage.setItem('theme', 'light');

    expect(open().theme()).toBe('light');
    expect(colorScheme()).toBe('light');
  });

  it('ignores a saved value that is not a theme', () => {
    localStorage.setItem('theme', 'purple');

    expect(open().theme()).toBe('dark');
  });

  it('changes the theme and saves it', () => {
    const service = open();

    service.toggle();
    TestBed.tick();

    expect(service.theme()).toBe('light');
    expect(colorScheme()).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');
  });
});
