import { Component, computed, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatCard } from '@angular/material/card';
import { AppErrorCode } from '../../model/app-error-code.model';
import { Icon } from '../icon/icon';
import { ICONS } from '../icon/icons';

/** One text per code. The build fails when a code of the API has none. */
const MESSAGES: Record<AppErrorCode, string> = {
  QUOTE_NOT_FOUND: $localize`:@@error.quoteNotFound:Y'a rien ici.`,
  INVALID_REQUEST: $localize`:@@error.invalidRequest:J'en veux pas de ta requête.`,
  UNAUTHENTICATED: $localize`:@@error.unauthenticated:Pas connecté.`,
  FORBIDDEN: $localize`:@@error.forbidden:Tu te crois chez Mémé ? Accès interdit.`,
  NOT_FOUND: $localize`:@@error.notFound:Ça existe pas !`,
  INTERNAL_ERROR: $localize`:@@error.internal:Ouais bah ça a foiré..`,
  SERVER_UNREACHABLE: $localize`:@@error.serverUnreachable:Impossible de joindre le serveur. Ptet qu'Internet est mort.`,
  TOO_MANY_REQUESTS: $localize`:@@error.tooManyRequests:On se calme ! Attends quelques secondes.`,
};

/** The errors that can go away by themselves. */
const TEMPORARY: readonly AppErrorCode[] = [
  'INTERNAL_ERROR',
  'SERVER_UNREACHABLE',
  'TOO_MANY_REQUESTS',
];

/** Replaces the content of a page that cannot be shown. */
@Component({
  selector: 'app-error-page',
  imports: [Icon, MatButton, MatCard],
  templateUrl: './error-page.html',
  styleUrl: './error-page.scss',
  // Screen readers read it as soon as it appears.
  host: { role: 'alert' },
})
export class ErrorPage {
  readonly code = input.required<AppErrorCode>();

  /** The visitor wants to try again. */
  readonly retry = output<void>();

  protected readonly icons = ICONS;
  protected readonly canRetry = computed(() => TEMPORARY.includes(this.code()));
  protected readonly message = computed(() => MESSAGES[this.code()]);
}
