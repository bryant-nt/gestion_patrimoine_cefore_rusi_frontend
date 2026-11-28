import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NotifyService } from '../services/notify.service';
import { ApiResponse } from './api.models';
import { Page } from '../metadata/resource.model';

export type Params = Record<string, string | number | boolean | null | undefined | (string | number)[]>;

/** Accès unifié à l'API REST : déballe ApiResponse, affiche les messages de succès, gère téléchargements et envois de fichiers. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private notify = inject(NotifyService);
  readonly base = environment.apiUrl;

  url(path: string): string {
    return path.startsWith('http') ? path : this.base + path;
  }

  params(p?: Params): HttpParams {
    let hp = new HttpParams();
    if (!p) { return hp; }
    for (const [k, v] of Object.entries(p)) {
      if (v === null || v === undefined || v === '') { continue; }
      hp = hp.set(k, Array.isArray(v) ? v.join(',') : String(v));
    }
    return hp;
  }

  get<T>(path: string, p?: Params): Observable<T> {
    return this.http.get<ApiResponse<T>>(this.url(path), { params: this.params(p) }).pipe(map(r => r.data));
  }

  page<T>(path: string, p?: Params): Observable<Page<T>> {
    return this.get<Page<T>>(path, p);
  }

  post<T>(path: string, body: unknown = {}, p?: Params, silencieux = false): Observable<T> {
    return this.http.post<ApiResponse<T>>(this.url(path), body ?? {}, { params: this.params(p) }).pipe(
      tap(r => { if (!silencieux && r?.message) { this.notify.success(r.message); } }), map(r => r?.data));
  }

  put<T>(path: string, body: unknown, p?: Params, silencieux = false): Observable<T> {
    return this.http.put<ApiResponse<T>>(this.url(path), body, { params: this.params(p) }).pipe(
      tap(r => { if (!silencieux && r?.message) { this.notify.success(r.message); } }), map(r => r?.data));
  }

  delete<T>(path: string, p?: Params): Observable<T> {
    return this.http.delete<ApiResponse<T>>(this.url(path), { params: this.params(p) }).pipe(
      tap(r => { if (r?.message) { this.notify.success(r.message); } }), map(r => r?.data));
  }

  upload<T>(path: string, form: FormData, p?: Params): Observable<T> {
    return this.http.post<ApiResponse<T>>(this.url(path), form, { params: this.params(p) }).pipe(
      tap(r => { if (r?.message) { this.notify.success(r.message); } }), map(r => r?.data));
  }

  /** Télécharge un fichier binaire (PDF, Excel, CSV…) et le propose à l'enregistrement. */
  download(path: string, p?: Params, nomParDefaut = 'export', ouvrir = false): Observable<void> {
    return this.http.get(this.url(path), { params: this.params(p), responseType: 'blob', observe: 'response' }).pipe(
      map((res: HttpResponse<Blob>) => {
        const nom = this.nomFichier(res.headers.get('Content-Disposition')) || nomParDefaut;
        const blob = res.body as Blob;
        const lien = URL.createObjectURL(blob);
        if (ouvrir && blob.type === 'application/pdf') {
          window.open(lien, '_blank');
        } else {
          const a = document.createElement('a');
          a.href = lien;
          a.download = nom;
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
        setTimeout(() => URL.revokeObjectURL(lien), 60000);
      }));
  }

  private nomFichier(cd: string | null): string | null {
    if (!cd) { return null; }
    const utf = /filename\*=UTF-8''([^;]+)/i.exec(cd);
    if (utf) { return decodeURIComponent(utf[1]); }
    const simple = /filename="?([^";]+)"?/i.exec(cd);
    return simple ? simple[1] : null;
  }
}
