import { Injectable, inject } from '@angular/core';
import { Observable, map, of, shareReplay, tap } from 'rxjs';
import { ApiService, Params } from '../api/api.service';
import { Registry } from '../metadata/resource-registry';
import { OptionItem } from '../metadata/resource.model';

/** Listes de choix des clés étrangères (/options) avec cache des libellés. */
@Injectable({ providedIn: 'root' })
export class OptionsService {
  private api = inject(ApiService);
  private libelles = new Map<string, Map<number, string>>();
  private enCours = new Map<string, Observable<OptionItem[]>>();

  libelle(o: OptionItem | null | undefined): string {
    if (!o) { return ''; }
    if (o.code && o.libelle && o.code !== o.libelle) { return `${o.code} — ${o.libelle}`; }
    return o.libelle || o.code || `#${o.id}`;
  }

  rechercher(table: string, q: string, filtres?: Params, taille = 30): Observable<OptionItem[]> {
    const meta = Registry.get(table);
    if (!meta) { return of([]); }
    const cle = `${table}|${q}|${JSON.stringify(filtres ?? {})}`;
    if (!this.enCours.has(cle)) {
      const obs = this.api.get<OptionItem[]>(`${meta.path}/options`, { q, size: taille, ...(filtres ?? {}) }).pipe(
        tap(l => this.memoriser(table, l)), shareReplay(1));
      this.enCours.set(cle, obs);
      setTimeout(() => this.enCours.delete(cle), 30000);
    }
    return this.enCours.get(cle)!;
  }

  /** Résout les libellés d'une liste d'identifiants (une requête par table). */
  resoudre(table: string, ids: (number | null | undefined)[]): Observable<Map<number, string>> {
    const meta = Registry.get(table);
    const cache = this.cache(table);
    const manquants = [...new Set(ids.filter((x): x is number => x !== null && x !== undefined && !cache.has(x)))];
    if (!meta || manquants.length === 0) { return of(cache); }
    return this.api.get<OptionItem[]>(`${meta.path}/options`, { ids: manquants, size: manquants.length }).pipe(
      tap(l => this.memoriser(table, l)), map(() => cache));
  }

  texte(table: string, id: number | null | undefined): string {
    if (id === null || id === undefined) { return ''; }
    return this.cache(table).get(id) ?? `#${id}`;
  }

  invalider(table: string): void {
    this.libelles.delete(table);
    for (const k of [...this.enCours.keys()]) {
      if (k.startsWith(table + '|')) { this.enCours.delete(k); }
    }
  }

  private cache(table: string): Map<number, string> {
    if (!this.libelles.has(table)) { this.libelles.set(table, new Map()); }
    return this.libelles.get(table)!;
  }

  private memoriser(table: string, l: OptionItem[]): void {
    const c = this.cache(table);
    (l ?? []).forEach(o => c.set(o.id, this.libelle(o)));
  }
}
