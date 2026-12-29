import { inputBinding, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Icon } from './icon';
import { IconName } from './icons';

describe('Icon', () => {
  it('draws the icon with this name', async () => {
    const name = signal<IconName>('lightMode');
    const fixture = TestBed.createComponent(Icon, { bindings: [inputBinding('name', name)] });
    const icon: HTMLElement = fixture.nativeElement;
    await fixture.whenStable();
    const lightMode = icon.innerHTML;

    name.set('darkMode');
    await fixture.whenStable();

    expect(icon.innerHTML).not.toBe(lightMode);
    expect(icon.getAttribute('aria-hidden')).toBe('true');
  });
});
