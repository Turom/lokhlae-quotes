import { TestBed } from '@angular/core/testing';
import { QuoteResponse } from '../../api';
import { ShareService } from '../../services/share/share';
import { allByTestId, byTestId } from '../../testing/by-test-id';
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

  async function show(quote: QuoteResponse, highlight = ''): Promise<void> {
    const fixture = TestBed.createComponent(QuoteCard);
    fixture.componentRef.setInput('quote', quote);
    fixture.componentRef.setInput('highlight', highlight);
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

  it('highlights the text in the quote and in its author', async () => {
    const quote = { ...SOUP, content: 'Une soupe\nde Camille.' };
    await show(quote, 'camille');

    expect(allByTestId('match').map((match) => match.textContent)).toEqual(['Camille', 'Camille']);
    // The highlight adds no space and keeps the line breaks.
    expect(byTestId('quote-content')?.textContent).toBe(quote.content);
  });

  it('highlights nothing by default', async () => {
    await show(SOUP);

    expect(allByTestId('match')).toEqual([]);
  });

  it('shares the link to the page of the quote', async () => {
    await show(SOUP);
    byTestId('share')?.click();

    expect(share).toHaveBeenCalledWith('/quotes/6');
  });
});
