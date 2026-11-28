import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, of, tap } from 'rxjs';
import { ApiService } from '../api/api.service';

export interface EntiteCtx { id: number; code: string; nom: string; sigle?: string; devise_base_id?: number; }
export interface ExerciceCtx { id: number; entite_id: number; code: string; libelle: string; date_debut: string; date_fin: string; statut: string; exercice_budgetaire_id?: number; }
export interface DeviseCtx { id: number; code: string; symbole?: string; nombre_decimales?: number; }

const CLE = 'cefore.contexte';

/** Contexte de travail global (entité, exercice comptable, exercice budgétaire) envoyé dans chaque requête. */
@Injectable({ providedIn: 'root' })
export class ContextService {
  private api = inject(ApiService);

  readonly entites = signal<EntiteCtx[]>([]);
  readonly exercicesComptables = signal<ExerciceCtx[]>([]);
  readonly exercicesBudgetaires = signal<ExerciceCtx[]>([]);
  readonly devises = signal<DeviseCtx[]>([]);
  readonly entiteId = signal<number | null>(null);
  readonly exerciceComptableId = signal<number | null>(null);
  readonly exerciceBudgetaireId = signal<number | null>(null);
  readonly version = signal(0);

  readonly entite = computed(() => this.entites().find(e => e.id === this.entiteId()) ?? null);
  readonly exercicesComptablesEntite = computed(() => this.exercicesComptables().filter(e => !this.entiteId() || e.entite_id === this.entiteId()));
  readonly exercicesBudgetairesEntite = computed(() => this.exercicesBudgetaires().filter(e => !this.entiteId() || e.entite_id === this.entiteId()));
  readonly exerciceComptable = computed(() => this.exercicesComptables().find(e => e.id === this.exerciceComptableId()) ?? null);
  readonly exerciceBudgetaire = computed(() => this.exercicesBudgetaires().find(e => e.id === this.exerciceBudgetaireId()) ?? null);
  readonly deviseBase = computed(() => this.devises().find(d => d.id === this.entite()?.devise_base_id)?.code ?? 'BIF');

  charger(): Observable<void> {
    return this.api.get<any>('/api/v1/contexte').pipe(
      tap(c => {
        this.entites.set(c.entites ?? []);
        this.exercicesComptables.set(c.exercicesComptables ?? []);
        this.exercicesBudgetaires.set(c.exercicesBudgetaires ?? []);
        this.devises.set(c.devises ?? []);
        const local = this.lireLocal();
        const pref = c.preference ?? {};
        const entite = this.valide(local.entiteId, this.entites()) ?? this.valide(pref.entite_id, this.entites()) ?? this.entites()[0]?.id ?? null;
        this.entiteId.set(entite);
        this.choisirExercices(local.exerciceComptableId ?? pref.exercice_comptable_id, local.exerciceBudgetaireId ?? pref.exercice_budgetaire_id);
      }),
      map(() => void 0));
  }

  changerEntite(id: number): void {
    this.entiteId.set(id);
    this.choisirExercices(null, null);
    this.memoriser();
  }

  changerExerciceComptable(id: number): void {
    this.exerciceComptableId.set(id);
    const ex = this.exerciceComptable();
    if (ex?.exercice_budgetaire_id) {
      this.exerciceBudgetaireId.set(ex.exercice_budgetaire_id);
    }
    this.memoriser();
  }

  changerExerciceBudgetaire(id: number): void {
    this.exerciceBudgetaireId.set(id);
    this.memoriser();
  }

  vider(): void {
    this.entites.set([]);
    this.entiteId.set(null);
    this.exerciceComptableId.set(null);
    this.exerciceBudgetaireId.set(null);
  }

  private choisirExercices(ec: number | null | undefined, eb: number | null | undefined): void {
    const ecs = this.exercicesComptablesEntite();
    const ebs = this.exercicesBudgetairesEntite();
    const ouvertC = ecs.find(e => e.statut === 'OUVERT') ?? ecs[0];
    const ouvertB = ebs.find(e => e.statut === 'OUVERT') ?? ebs[0];
    this.exerciceComptableId.set(this.valide(ec, ecs) ?? ouvertC?.id ?? null);
    this.exerciceBudgetaireId.set(this.valide(eb, ebs) ?? ouvertB?.id ?? null);
  }

  private memoriser(): void {
    const v = { entiteId: this.entiteId(), exerciceComptableId: this.exerciceComptableId(), exerciceBudgetaireId: this.exerciceBudgetaireId() };
    localStorage.setItem(CLE, JSON.stringify(v));
    this.version.update(x => x + 1);
    this.api.put('/api/v1/contexte/preference', v, undefined, true).subscribe({ error: () => void 0 });
  }

  private lireLocal(): { entiteId?: number; exerciceComptableId?: number; exerciceBudgetaireId?: number } {
    try {
      return JSON.parse(localStorage.getItem(CLE) || '{}');
    } catch {
      return {};
    }
  }

  private valide(id: number | null | undefined, liste: { id: number }[]): number | null {
    return id && liste.some(x => x.id === id) ? id : null;
  }

  static vide(): Observable<void> {
    return of(void 0);
  }
}
