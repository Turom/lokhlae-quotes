import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { QuoteResponse, QuotesService } from './api';
import { appConfig } from './app.config';

const SOUP: QuoteResponse = {
  id: 6,
  content: 'Une soupe est une boisson.',
  author: null,
  postedAt: '2021-08-17T15:26:00Z',
};

describe('appConfig', () => {
  it('calls the API on the address of the pages', async () => {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, provideHttpClientTesting()],
    });
    const answer = firstValueFrom(TestBed.inject(QuotesService).getRandomQuote({ except: 7 }));

    TestBed.inject(HttpTestingController).expectOne('/api/v1/quotes/random?except=7').flush(SOUP);

    expect(await answer).toEqual(SOUP);
  });
});
