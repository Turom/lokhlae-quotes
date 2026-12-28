import { ErrorCode } from '../api';

/** The codes of the API, and the case where it did not answer at all. */
export type AppErrorCode = ErrorCode | 'SERVER_UNREACHABLE';
