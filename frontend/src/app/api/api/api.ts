export * from './auth.service';
import { AuthService } from './auth.service';
export * from './quotes.service';
import { QuotesService } from './quotes.service';
export const APIS = [AuthService, QuotesService];
