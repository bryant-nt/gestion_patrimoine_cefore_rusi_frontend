import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData } from 'chart.js';
import { RouterLink } from '@angular/router';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { ContextService } from '../../core/context/context.service';
import { DialogService } from '../../core/services/dialog.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { AutoTableComponent } from '../../shared/components/auto-table.component';
import { barres, donut, nombre, optionsAxes, optionsDonut } from '../../shared/charts';

/** Tableau de bord RH : effectifs, répartition, contrats à échéance, congés en cours, initialisation des droits à congé. */
@Component({
  selector: 'app-effectifs',
  standalone: true,
  imports: [RouterLink, ...MATERIAL, BaseChartDirective, PageHeaderComponent, StatCardComponent, AutoTableComponent],
  template: `
    <app-page-header title="Ressources humaines" icon="groups" subtitle="Effectifs, contrats et congés de l'entité"
                     [crumbs]="[{ label: 'Ressources humaines', link: '/app/m/rh' }, { label: 'Tableau de bord' }]">
      @if (auth.has('CONGES_CREER')) { <button mat-stroked-button (click)="initialiserConges()"><mat-icon>event_available</mat-icon> Initialiser les congés de l'année</button> }
      <a mat-flat-button color="primary" routerLink="/app/r/employes"><mat-icon>badge</mat-icon> Employés</a>
    </app-page-header>
    @if (d(); as d) {
      <div class="kpis">
        <app-stat-card label="Effectif total" [value]="total()" icon="groups" tone="blue"></app-stat-card>
        <app-stat-card label="Actifs" [value]="statut('ACTIF')" icon="how_to_reg" tone="green"></app-stat-card>
        <app-stat-card label="En congé" [value]="d.congesEnCours?.length ?? 0" icon="beach_access" tone="teal"></app-stat-card>
        <app-stat-card label="Contrats à échéance (60 j)" [value]="d.contratsAEcheance?.length ?? 0" icon="event_busy" tone="orange"></app-stat-card>
      </div>
      <div class="grid-3">
        <div class="card"><h3 class="card-title">Par catégorie</h3>@if (cat(); as c) {<div class="chart-box petit"><canvas baseChart type="doughnut" [data]="c" [options]="optD"></canvas></div>}</div>
        <div class="card"><h3 class="card-title">Par sexe</h3>@if (sexe(); as c) {<div class="chart-box petit"><canvas baseChart type="doughnut" [data]="c" [options]="optD"></canvas></div>}</div>
        <div class="card"><h3 class="card-title">Par statut</h3>@if (statuts(); as c) {<div class="chart-box petit"><canvas baseChart type="bar" [data]="c" [options]="optB"></canvas></div>}</div>
      </div>
      <div class="grid-2" style="margin-top:16px">
        <div class="card"><h3 class="card-title">Contrats arrivant à échéance</h3><app-auto-table [rows]="d.contratsAEcheance || []" vide="Aucun contrat à échéance"></app-auto-table></div>
        <div class="card"><h3 class="card-title">Congés en cours</h3><app-auto-table [rows]="d.congesEnCours || []" vide="Personne en congé"></app-auto-table></div>
      </div>
    }`
})
export class EffectifsPage {
  private api = inject(ApiService);
  private ctx = inject(ContextService);
  private dialogs = inject(DialogService);
  auth = inject(AuthService);
  readonly d = signal<any>(null);
  optD = optionsDonut();
  optB = optionsAxes();
  total = computed(() => (this.d()?.parStatut ?? []).reduce((a: number, x: any) => a + nombre(x.nombre), 0));
  cat = computed<ChartData<'doughnut'> | null>(() => { const l: any[] = this.d()?.parCategorie ?? []; return l.length ? donut(l.map(x => x.categorie), l.map(x => nombre(x.nombre))) : null; });
  sexe = computed<ChartData<'doughnut'> | null>(() => { const l: any[] = this.d()?.parSexe ?? []; return l.length ? donut(l.map(x => x.sexe === 'M' ? 'Hommes' : x.sexe === 'F' ? 'Femmes' : x.sexe), l.map(x => nombre(x.nombre))) : null; });
  statuts = computed<ChartData<'bar'> | null>(() => { const l: any[] = this.d()?.parStatut ?? []; return l.length ? barres(l.map(x => x.statut), [{ label: 'Employés', data: l.map(x => nombre(x.nombre)) }]) : null; });

  constructor() {
    effect(() => { this.ctx.version(); this.ctx.entiteId(); untracked(() => this.charger()); });
  }

  charger(): void {
    this.api.get<any>('/api/v1/rh/operations/effectifs').subscribe(d => this.d.set(d));
  }

  statut(s: string): number {
    return nombre((this.d()?.parStatut ?? []).find((x: any) => x.statut === s)?.nombre);
  }

  initialiserConges(): void {
    this.dialogs.formulaire<{ annee: number }>({ titre: 'Initialiser les droits à congé', icone: 'event_available', valider: 'Initialiser',
      champs: [{ name: 'annee', label: 'Année', type: 'int', required: true, defaut: new Date().getFullYear() }] })
      .subscribe(v => this.api.post('/api/v1/rh/operations/conges/initialiser', {}, { annee: v.annee }).subscribe());
  }
}
