import { HttpErrorResponse } from '@angular/common/http';
import { toErrorCode } from './to-error-code';

describe('toErrorCode', () => {
  it('is undefined without an error', () => {
    expect(toErrorCode(undefined)).toBeUndefined();
  });

  it('gives the code of the API', () => {
    const error = new HttpErrorResponse({ status: 404, error: { code: 'QUOTE_NOT_FOUND' } });

    expect(toErrorCode(error)).toBe('QUOTE_NOT_FOUND');
  });

  it.each([0, 504])('says when the server did not answer, with the status %i', (status) => {
    expect(toErrorCode(new HttpErrorResponse({ status }))).toBe('SERVER_UNREACHABLE');
  });

  it('says when nginx refused because of too many requests', () => {
    const error = new HttpErrorResponse({ status: 429, error: '<html></html>' });

    expect(toErrorCode(error)).toBe('TOO_MANY_REQUESTS');
  });

  it.each([
    ['a code it does not know', new HttpErrorResponse({ status: 418, error: { code: 'NEW' } })],
    ['an answer without a code', new HttpErrorResponse({ status: 502, error: '<html></html>' })],
    ['an answer without a body', new HttpErrorResponse({ status: 500, error: null })],
    ['a bug', new Error('Oops')],
  ])('gives the general code for %s', (_, error) => {
    expect(toErrorCode(error)).toBe('INTERNAL_ERROR');
  });
});
