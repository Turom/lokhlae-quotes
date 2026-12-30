import { HttpErrorResponse } from '@angular/common/http';
import { ErrorCode } from '../../api';
import { AppErrorCode } from '../../model/app-error-code.model';

const API_CODES: readonly unknown[] = Object.values(ErrorCode);

/** Finds the code to give to `ErrorPage` in the error of a resource. Undefined when there is no error. */
export function toErrorCode(error: unknown): AppErrorCode | undefined {
  if (!error) {
    return undefined;
  }
  if (error instanceof HttpErrorResponse) {
    // Angular's status for a request without an answer. With the service worker, which answers instead, it is 504.
    if (error.status === 0 || error.status === 504) {
      return 'SERVER_UNREACHABLE';
    }
    // From the limit in nginx.conf, which does not send a code.
    if (error.status === 429) {
      return 'TOO_MANY_REQUESTS';
    }
    const code: unknown = error.error?.code;
    if (isApiCode(code)) {
      return code;
    }
  }
  // An answer that does not come from our API, a code added after this page was loaded, or a bug.
  return ErrorCode.InternalError;
}

function isApiCode(code: unknown): code is ErrorCode {
  return API_CODES.includes(code);
}
