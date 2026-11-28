import { ErrorHandler, Injectable, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ClientLogService } from './client-log.service';

/** Capture les erreurs JavaScript non gérées et les journalise côté serveur. */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private logs = inject(ClientLogService);

  handleError(error: unknown): void {
    if (error instanceof HttpErrorResponse) {
      return;
    }
    const e = error as Error;
    console.error(error);
    this.logs.envoyer('ERROR', 'ERREUR_FRONTEND', e?.message ?? String(error), e?.stack);
  }
}
