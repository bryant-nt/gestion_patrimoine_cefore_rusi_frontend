import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { NotifyService } from '../services/notify.service';
import { ClientLogService } from '../errors/client-log.service';

/** Traduit les erreurs HTTP en messages clairs et journalise les erreurs serveur. */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notify = inject(NotifyService);
  const logs = inject(ClientLogService);
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (req.url.includes('/api/v1/journaux/client')) {
        return throwError(() => err);
      }
      const body: any = err.error instanceof Blob ? null : err.error;
      let msg = body?.message as string | undefined;
      if (body?.erreurs && Object.keys(body.erreurs).length) {
        msg = Object.entries(body.erreurs).map(([k, v]) => `${k} : ${v}`).join(' — ');
      }
      switch (err.status) {
        case 0:
          msg = 'Serveur injoignable : vérifiez votre connexion ou contactez l\'administrateur.';
          break;
        case 401:
          if (!req.url.includes('/auth/login')) { return throwError(() => err); }
          break;
        case 403:
          msg = msg || 'Vous n\'avez pas la permission d\'effectuer cette action.';
          break;
        case 404:
          msg = msg || 'Ressource introuvable.';
          break;
        case 409:
          msg = msg || 'Conflit : l\'enregistrement a été modifié entre-temps.';
          break;
        default:
          if (err.status >= 500) {
            msg = (msg || 'Erreur interne du serveur.') + (body?.correlationId ? ` (réf. ${body.correlationId})` : '');
            logs.envoyer('ERROR', 'ERREUR_HTTP', `${req.method} ${req.url} → ${err.status}`, undefined, body?.correlationId);
          }
      }
      if (msg && !(req.url.includes('/auth/login') && body?.message === 'MFA_REQUIS')) {
        notify.error(msg);
      }
      return throwError(() => err);
    }));
};
