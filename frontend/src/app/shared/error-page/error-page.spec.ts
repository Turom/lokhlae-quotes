import { TestBed } from '@angular/core/testing';
import { byTestId } from '../../testing/by-test-id';
import { ErrorPage } from './error-page';

describe('ErrorPage', () => {
  it('shows a different text for each code', async () => {
    const fixture = TestBed.createComponent(ErrorPage);
    fixture.componentRef.setInput('code', 'QUOTE_NOT_FOUND');
    await fixture.whenStable();
    const notFound = byTestId('error-message')?.textContent;
    expect(notFound).toBeTruthy();

    fixture.componentRef.setInput('code', 'SERVER_UNREACHABLE');
    await fixture.whenStable();
    const unreachable = byTestId('error-message')?.textContent;
    expect(unreachable).toBeTruthy();
    expect(unreachable).not.toBe(notFound);
  });

  it('only offers to try again when it can help', async () => {
    const fixture = TestBed.createComponent(ErrorPage);
    fixture.componentRef.setInput('code', 'QUOTE_NOT_FOUND');
    await fixture.whenStable();
    expect(byTestId('retry')).toBeNull();

    fixture.componentRef.setInput('code', 'INTERNAL_ERROR');
    await fixture.whenStable();
    expect(byTestId('retry')).not.toBeNull();
  });
});
