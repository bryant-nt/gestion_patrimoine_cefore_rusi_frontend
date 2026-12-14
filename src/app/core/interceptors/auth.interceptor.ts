import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ContextService } from '../context/context.service';

function uuid(): string {
  return (crypto as any)?.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

/** Ajoute le jeton, le contexte (entité, exercices) et l'identifiant de corrélation ; renouvelle le jeton sur 401. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const ctx = inject(ContextService);
  const publique = /\/api\/v1\/auth\/(login|refresh|mot-de-passe-oublie|reinitialiser-mot-de-passe)/.test(req.url);

  const preparer = (r: HttpRequest<unknown>, token: string | null) => {
    const headers: Record<string, string> = { 'X-Correlation-Id': uuid() };
    if (token && !publique) { headers['Authorization'] = `Bearer ${token}`; }
    if (ctx.entiteId()) { headers['X-Entite-Id'] = String(ctx.entiteId()); }
    if (ctx.exerciceComptableId()) { headers['X-Exercice-Comptable-Id'] = String(ctx.exerciceComptableId()); }
    if (ctx.exerciceBudgetaireId()) { headers['X-Exercice-Budgetaire-Id'] = String(ctx.exerciceBudgetaireId()); }
    return r.clone({ setHeaders: headers });
  };

  return next(preparer(req, auth.accessToken)).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status !== 401 || publique || req.url.includes('/auth/logout')) {
        return throwError(() => err);
      }
      // Seul l'échec du renouvellement ferme la session ; une erreur métier sur la requête rejouée
      // (422, 403…) est simplement transmise à l'écran.
      return auth.refresh().pipe(
        catchError(e => {
          auth.expirer();
          return throwError(() => e);
        }),
        switchMap(t => next(preparer(req, t))));
    }));
};
