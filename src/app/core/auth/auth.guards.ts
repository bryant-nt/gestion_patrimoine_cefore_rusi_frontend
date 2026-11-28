import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Exige une session ouverte. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.connecte()) {
    return auth.changementRequis() ? router.parseUrl('/changer-mot-de-passe') : true;
  }
  return router.parseUrl('/connexion');
};

/** Écran de connexion réservé aux visiteurs non connectés. */
export const visiteurGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.connecte() ? inject(Router).parseUrl('/app/tableau-de-bord') : true;
};

/** Exige une des permissions listées dans data.permissions. */
export const permissionGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const perms: string[] = route.data?.['permissions'] ?? [];
  if (perms.length === 0 || auth.hasAny(...perms)) {
    return true;
  }
  return inject(Router).parseUrl('/app/acces-refuse');
};

/** Session ouverte (même si le changement de mot de passe est requis). */
export const sessionGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.connecte() ? true : inject(Router).parseUrl('/connexion');
};
