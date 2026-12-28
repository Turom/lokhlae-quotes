import { TestBed } from '@angular/core/testing';
import { RevealService } from './reveal';

describe('RevealService', () => {
  const origin = document.createElement('button');
  const root = document.documentElement;

  function open(reducedMotion: boolean) {
    let finish: () => void = () => undefined;
    const startViewTransition = vi.fn((update: () => void) => {
      update();
      const finished = new Promise<void>((resolve) => (finish = resolve));
      return { ready: Promise.resolve(), finished };
    });
    const fakeDocument = {
      documentElement: root,
      defaultView: { matchMedia: () => ({ matches: reducedMotion }) },
      startViewTransition,
    };
    const service = TestBed.inject(RevealService);
    // Only this service gets the fake document. Angular needs the real one.
    Object.assign(service, { document: fakeDocument });
    return { service, startViewTransition, finish: () => finish() };
  }

  it('makes the change inside the animation, then cleans up', async () => {
    const { service, startViewTransition, finish } = open(false);
    const change = vi.fn();

    service.run(origin, change);
    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(change).toHaveBeenCalledOnce();
    expect(root.classList).toContain('reveal');

    finish();
    await vi.waitFor(() => expect(root.classList).not.toContain('reveal'));
  });

  it('makes the change without animation when the visitor prefers less motion', () => {
    const { service, startViewTransition } = open(true);
    const change = vi.fn();

    service.run(origin, change);

    expect(startViewTransition).not.toHaveBeenCalled();
    expect(change).toHaveBeenCalledOnce();
  });
});
