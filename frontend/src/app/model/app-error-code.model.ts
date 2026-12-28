import { ErrorCode } from '../api';

/** The codes of the API, and the cases where it did not answer: nothing at all, or nginx refused the request. */
export type AppErrorCode = ErrorCode | 'SERVER_UNREACHABLE' | 'TOO_MANY_REQUESTS';
