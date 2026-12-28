import { TestBed } from '@angular/core/testing';
import { QuoteResponse } from '../../api';
import { ShareService } from '../../services/share/share';
import { byTestId } from '../../testing/by-test-id';
import { QuoteCard } from './quote-card';

const SOUP: QuoteResponse = {
  id: 6,
  content: 'Une soupe est une boisson.',
  author: 'Camille',
  postedAt: '2021-08-17T15:26:00Z',
};

describe('QuoteCard', () => {
  const share = vi.fn(() => Promise.resolve());

  beforeEach(() => {
    share.mockClear();
    TestBed.configureTestingModule({
      providers: [{ provide: ShareService, useValue: { share } }],
    });
  });

  async function show(quote: QuoteResponse): Promise<void> {
    const fixture = TestBed.createComponent(QuoteCard);
    fixture.componentRef.setInput('quote', quote);
    await fixture.whenStable();
  }

  it('signs the quote with its author', async () => {
    await show(SOUP);

    expect(byTestId('quote-author')?.textContent).toContain('Camille');
  });

  it('shows no signature when the quote has no author', async () => {
    await show({ ...SOUP, author: null });

    expect(byTestId('quote-author')).toBeNull();
  });

  it('shares the signed quote with a link to its page', async () => {
    await show(SOUP);
    byTestId('share')?.click();

    expect(share).toHaveBeenCalledWith('Une soupe est une boisson.\n— Camille', '/quotes/6');
  });

  it('shares only the text of a quote that has no author', async () => {
    await show({ ...SOUP, author: null });
    byTestId('share')?.click();

    expect(share).toHaveBeenCalledWith('Une soupe est une boisson.', '/quotes/6');
  });
});
