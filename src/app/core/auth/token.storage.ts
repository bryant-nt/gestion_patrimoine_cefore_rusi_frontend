const ACCESS = 'cefore.access';
const REFRESH = 'cefore.refresh';

/** Stockage des jetons : le jeton d'accès (15 min) en mémoire de session, le jeton de rafraîchissement en stockage local. */
export const TokenStorage = {
  access(): string | null { return sessionStorage.getItem(ACCESS); },
  refresh(): string | null { return localStorage.getItem(REFRESH); },
  save(access: string, refresh: string): void {
    sessionStorage.setItem(ACCESS, access);
    localStorage.setItem(REFRESH, refresh);
  },
  clear(): void {
    sessionStorage.removeItem(ACCESS);
    localStorage.removeItem(REFRESH);
  }
};
