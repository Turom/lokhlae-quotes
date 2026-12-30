import { inputBinding, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { IconShape } from '../../model/icon-shape.model';
import { byTestId } from '../../testing/by-test-id';
import { Icon } from './icon';

describe('Icon', () => {
  it('draws the icon that it receives', async () => {
    const square: IconShape = { viewBox: '0 0 1 1', path: 'M0 0h1v1H0z' };
    const triangle: IconShape = { viewBox: '0 0 2 2', path: 'M0 0h2v2z' };
    const shape = signal(square);
    const fixture = TestBed.createComponent(Icon, { bindings: [inputBinding('icon', shape)] });
    const icon: HTMLElement = fixture.nativeElement;
    await fixture.whenStable();

    expect(icon.innerHTML).toContain(square.path);
    expect(icon.innerHTML).toContain(square.viewBox);

    shape.set(triangle);
    await fixture.whenStable();

    expect(icon.innerHTML).toContain(triangle.path);
    expect(icon.innerHTML).toContain(triangle.viewBox);
    expect(byTestId('icon')?.getAttribute('aria-hidden')).toBe('true');
  });
});
