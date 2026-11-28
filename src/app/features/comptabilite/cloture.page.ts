import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { ContextService } from '../../core/context/context.service';
import { DialogService } from '../../core/services/dialog.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusChipComponent } from '../../shared/components/status-chip.component';
import { DateFrPipe } from '../../shared/pipes/date-fr.pipe';
import { formatAuto, libelleCle } from '../../shared/components/value';

/** Clôtures : contrôles préalables, clôture des périodes et de l'exercice (à-nouveaux), réouverture, création d'exercice. */
@Component({
  selector: 'app-cloture',
  standalone: true,
  imports: [...MATERIAL, PageHeaderComponent, StatusChipComponent, DateFrPipe],
  template: `
    <app-page-header title="Clôtures comptables" icon="lock_clock" subtitle="Clôture mensuelle des périodes, clôture annuelle avec génération des à-nouveaux"
                     [crumbs]="[{ label: 'Comptabilité générale', link: '/app/m/comptabilite' }, { label: 'Clôtures' }]">
      @if (auth.has('EXERCICES_COMPTABLES_CREER')) { <button mat-flat-button color="primary" (click)="nouvelExercice()"><mat-icon>add</mat-icon> Nouvel exercice</button> }
    </app-page-header>
    <div class="exos">
      @for (e of exercices(); track e.id) {
        <button class="exo" [class.actif]="e.id === exerciceId()" (click)="choisir(e.id)"><b>{{ e.code }}</b><small>{{ e.date_debut | dateFr }} → {{ e.date_fin | dateFr }}</small><app-status [value]="e.statut"></app-status></button>
      }
    </div>
    <div class="grid-2-1">
      <div class="card">
        <h3 class="card-title">Périodes <small>clôture mensuelle</small></h3>
        <table class="etat"><thead><tr><th>N°</th><th>Période</th><th>Du</th><th>Au</th><th>Statut</th><th></th></tr></thead>
          <tbody>@for (p of periodes(); track p.id) {
            <tr><td>{{ p.numero }}</td><td>{{ p.libelle }}</td><td>{{ p.dateDebut | dateFr }}</td><td>{{ p.dateFin | dateFr }}</td><td><app-status [value]="p.statut"></app-status></td>
              <td class="num">
                @if (p.statut === 'OUVERTE' && auth.has('PERIODES_COMPTABLES_CLOTURER')) { <button mat-stroked-button (click)="cloturerPeriode(p)"><mat-icon>lock</mat-icon> Clôturer</button> }
                @if (p.statut !== 'OUVERTE' && auth.has('PERIODES_COMPTABLES_ROUVRIR')) { <button mat-button (click)="rouvrirPeriode(p)"><mat-icon>lock_open</mat-icon> Rouvrir</button> }
              </td></tr>
          }</tbody></table>
      </div>
      <div class="card">
        <h3 class="card-title">Contrôles de clôture annuelle</h3>
        @if (controle(); as c) {
          <dl class="kv">@for (k of cles(c); track k) {<dt>{{ lib(k) }}</dt><dd>{{ fmt(k, c[k]) }}</dd>}</dl>
          @for (b of c.bloquants || []; track $index) { <div class="bloq"><mat-icon>error</mat-icon> {{ b }}</div> }
          @for (a of c.avertissements || []; track $index) { <div class="avert"><mat-icon>warning</mat-icon> {{ a }}</div> }
          <div class="actions">
            @if (auth.has('COMPTABILITE_CLOTURE_EXERCICE')) {
              <button mat-flat-button color="warn" [disabled]="!c.cloturePossible" (click)="cloturerExercice()"><mat-icon>lock</mat-icon> Clôturer l'exercice</button>
            }
            @if (auth.has('EXERCICES_COMPTABLES_ROUVRIR')) { <button mat-stroked-button (click)="rouvrirExercice()"><mat-icon>lock_open</mat-icon> Rouvrir</button> }
          </div>
        }
      </div>
    </div>`,
  styles: [`.exos { display:flex; gap:10px; flex-wrap:wrap; margin-bottom:16px; }
    .exo { display:flex; flex-direction:column; gap:4px; align-items:flex-start; padding:12px 16px; border-radius:14px; border:1px solid var(--border); background:var(--surface); cursor:pointer; font:inherit; color:var(--text); }
    .exo.actif { border-color:var(--accent); box-shadow:0 0 0 3px var(--accent-soft); } .exo small { color:var(--text-muted); }
    .kv { display:grid; grid-template-columns:1fr auto; gap:6px 12px; } dt { color:var(--text-muted); } dd { margin:0; font-weight:600; text-align:right; }
    .bloq, .avert { display:flex; gap:8px; align-items:center; padding:8px 10px; border-radius:10px; margin-top:8px; font-size:.86rem; }
    .bloq { background:#fee2e2; color:#991b1b; } .avert { background:#fef3c7; color:#92400e; } .actions { display:flex; gap:8px; margin-top:16px; flex-wrap:wrap; }`]
})
export class CloturePage implements OnInit {
  private api = inject(ApiService);
  private ctx = inject(ContextService);
  private dialogs = inject(DialogService);
  private route = inject(ActivatedRoute);
  auth = inject(AuthService);
  readonly exercices = signal<any[]>([]);
  readonly periodes = signal<any[]>([]);
  readonly controle = signal<any>(null);
  readonly exerciceId = signal<number | null>(null);
  lib = libelleCle;
  fmt = formatAuto;

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap.get('exercice');
    this.chargerExercices(q ? Number(q) : this.ctx.exerciceComptableId());
  }

  chargerExercices(choix?: number | null): void {
    this.api.get<any>('/api/v1/contexte').subscribe(c => {
      const l = (c.exercicesComptables ?? []).filter((e: any) => e.entite_id === this.ctx.entiteId());
      this.exercices.set(l);
      this.choisir(choix ?? l[0]?.id ?? null);
    });
  }

  choisir(id: number | null): void {
    this.exerciceId.set(id);
    if (!id) { return; }
    this.api.page<any>('/api/v1/exercice/periodes-comptables', { exerciceComptableId: id, size: 30, sort: 'numero,asc', tousExercices: true }).subscribe(p => this.periodes.set(p.content));
    this.api.get<any>(`/api/v1/comptabilite/cloture/exercices/${id}/controle`).subscribe({ next: c => this.controle.set(c), error: () => this.controle.set(null) });
  }

  cles(c: Record<string, unknown>): string[] {
    return Object.keys(c).filter(k => typeof c[k] !== 'object' || c[k] === null);
  }

  cloturerPeriode(p: any): void {
    this.dialogs.confirmer({ titre: `Clôturer ${p.libelle}`, message: 'Plus aucune écriture ne pourra être passée sur cette période.', motif: 'optionnel', confirmer: 'Clôturer' })
      .subscribe(r => this.api.post(`/api/v1/comptabilite/cloture/periodes/${p.id}/cloturer`, { motif: r.motif }).subscribe(() => this.choisir(this.exerciceId())));
  }

  rouvrirPeriode(p: any): void {
    this.dialogs.confirmer({ titre: `Rouvrir ${p.libelle}`, message: 'La réouverture est tracée dans l’historique des clôtures.', motif: 'obligatoire', danger: true, confirmer: 'Rouvrir' })
      .subscribe(r => this.api.post(`/api/v1/comptabilite/cloture/periodes/${p.id}/rouvrir`, { motif: r.motif }).subscribe(() => this.choisir(this.exerciceId())));
  }

  cloturerExercice(): void {
    this.dialogs.confirmer({ titre: 'Clôture annuelle', message: 'Le résultat sera affecté et les à-nouveaux générés sur l’exercice suivant. Opération majeure, tracée.', motif: 'optionnel', danger: true, confirmer: 'Clôturer l’exercice' })
      .subscribe(r => this.api.post(`/api/v1/comptabilite/cloture/exercices/${this.exerciceId()}/cloturer`, { motif: r.motif }).subscribe(() => this.chargerExercices(this.exerciceId())));
  }

  rouvrirExercice(): void {
    this.dialogs.confirmer({ titre: 'Rouvrir l’exercice', message: 'Les à-nouveaux générés seront annulés si possible.', motif: 'obligatoire', danger: true, confirmer: 'Rouvrir' })
      .subscribe(r => this.api.post(`/api/v1/comptabilite/cloture/exercices/${this.exerciceId()}/rouvrir`, { motif: r.motif }).subscribe(() => this.chargerExercices(this.exerciceId())));
  }

  nouvelExercice(): void {
    this.dialogs.formulaire<any>({
      titre: 'Nouvel exercice comptable', icone: 'event_note', valider: 'Créer', description: 'Les 12 périodes mensuelles sont générées automatiquement.',
      champs: [
        { name: 'code', label: 'Code', type: 'string', required: true, maxLength: 30 }, { name: 'libelle', label: 'Libellé', type: 'string', required: true },
        { name: 'dateDebut', label: 'Date de début', type: 'date', required: true }, { name: 'dateFin', label: 'Date de fin', type: 'date', required: true },
        { name: 'exerciceBudgetaireId', label: 'Exercice budgétaire associé', type: 'fk', fk: 'exercices_budgetaires' }
      ]
    }).subscribe(v => this.api.post<any>('/api/v1/comptabilite/cloture/exercices', v).subscribe(() => { this.ctx.charger().subscribe(); this.chargerExercices(); }));
  }
}
