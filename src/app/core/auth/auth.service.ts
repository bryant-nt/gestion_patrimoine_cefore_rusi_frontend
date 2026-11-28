import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, shareReplay, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../api/api.models';
import { AuthResponse, CurrentUser } from './auth.models';
import { TokenStorage } from './token.storage';

/** Authentification JWT : connexion (MFA), rafraîchissement avec rotation, déconnexion, permissions. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private base = environment.apiUrl + '/api/v1/auth';
  private refresh$: Observable<string> | null = null;

  readonly user = signal<CurrentUser | null>(null);
  readonly changementRequis = signal(false);
  readonly connecte = computed(() => this.user() !== null);
  readonly nomComplet = computed(() => {
    const u = this.user();
    return u ? `${u.prenom ?? ''} ${u.nom ?? ''}`.trim() || u.nomUtilisateur : '';
  });
  readonly initiales = computed(() => {
    const u = this.user();
    if (!u) { return '?'; }
    return ((u.prenom?.[0] ?? '') + (u.nom?.[0] ?? u.nomUtilisateur?.[0] ?? '')).toUpperCase();
  });
  private perms = computed(() => new Set(this.user()?.permissions ?? []));

  get accessToken(): string | null {
    return TokenStorage.access();
  }

  login(identifiant: string, motDePasse: string, codeMfa?: string): Observable<AuthResponse> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.base}/login`, { identifiant, motDePasse, codeMfa: codeMfa || null })
      .pipe(map(r => r.data), tap(a => this.ouvrirSession(a)));
  }

  /** Renouvelle le jeton d'accès ; un seul appel concurrent. */
  refresh(): Observable<string> {
    const rt = TokenStorage.refresh();
    if (!rt) {
      return throwError(() => new Error('Session expirée'));
    }
    if (!this.refresh$) {
      this.refresh$ = this.http.post<ApiResponse<AuthResponse>>(`${this.base}/refresh`, { refreshToken: rt }).pipe(
        map(r => r.data),
        tap(a => this.ouvrirSession(a)),
        map(a => a.accessToken),
        finalize(() => { this.refresh$ = null; }),
        shareReplay(1));
    }
    return this.refresh$;
  }

  /** Recharge le profil au démarrage de l'application si une session existe. */
  restaurer(): Observable<boolean> {
    if (!TokenStorage.refresh()) {
      return of(false);
    }
    const charger = () => this.http.get<ApiResponse<CurrentUser>>(`${this.base}/me`).pipe(map(r => { this.user.set(r.data); return true; }));
    const tentative = TokenStorage.access() ? charger() : this.refresh().pipe(map(() => true));
    return tentative.pipe(catchError(() => { TokenStorage.clear(); this.user.set(null); return of(false); }));
  }

  rechargerProfil(): Observable<CurrentUser> {
    return this.http.get<ApiResponse<CurrentUser>>(`${this.base}/me`).pipe(map(r => r.data), tap(u => this.user.set(u)));
  }

  logout(): void {
    const fin = () => {
      TokenStorage.clear();
      this.user.set(null);
      this.router.navigate(['/connexion']);
    };
    if (TokenStorage.access()) {
      this.http.post(`${this.base}/logout`, {}).subscribe({ next: fin, error: fin });
    } else {
      fin();
    }
  }

  expirer(): void {
    TokenStorage.clear();
    this.user.set(null);
    this.router.navigate(['/connexion'], { queryParams: { expire: 1 } });
  }

  has(code: string): boolean {
    const u = this.user();
    return !!u && (u.superAdmin || this.perms().has(code));
  }

  hasAny(...codes: string[]): boolean {
    return codes.some(c => this.has(c));
  }

  /** Permission sur une ressource : TABLE_ACTION. */
  can(resource: string, action: string): boolean {
    return this.has(`${resource}_${action}`);
  }

  private ouvrirSession(a: AuthResponse): void {
    TokenStorage.save(a.accessToken, a.refreshToken);
    this.user.set(a.utilisateur);
    this.changementRequis.set(!!a.changementMotDePasseRequis);
  }
}
