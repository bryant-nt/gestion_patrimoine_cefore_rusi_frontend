import { Component, computed, inject, signal } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData } from 'chart.js';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { DynamicFieldsComponent } from '../../shared/components/dynamic-fields.component';
import { AutoTableComponent } from '../../shared/components/auto-table.component';
import { FieldDef, buildGroup, serialize } from '../../shared/components/dynamic-form';
import { ResourceTableComponent } from '../crud/resource-table.component';
import { abreger } from '../../shared/pipes/montant.pipe';
import { barres, nombre, optionsAxes } from '../../shared/charts';

/** Simulateur d'emprunt : annuités constantes ou amortissement constant, génération de l'échéancier, suivi des échéances. */
@Component({
  selector: 'app-echeancier',
  standalone: true,
  imports: [...MATERIAL, BaseChartDirective, PageHeaderComponent, StatCardComponent, DynamicFieldsComponent, AutoTableComponent, ResourceTableComponent],
  template: `
    <app-page-header title="Simulateur et échéanciers d'emprunt" icon="calculate" subtitle="Simulez puis enregistrez l'échéancier ; chaque échéance se paie depuis la liste (pièce comptable générée)"
                     [crumbs]="[{ label: 'Prévisions', link: '/app/m/previsions' }, { label: 'Échéancier' }]"></app-page-header>
    <div class="card">
      <app-dynamic-fields [group]="form" [defs]="champs"></app-dynamic-fields>
      <div style="display:flex; gap:10px; justify-content:flex-end">
        <button mat-stroked-button (click)="simuler()"><mat-icon>play_arrow</mat-icon> Simuler</button>
        @if (auth.has('EMPRUNTS_ECHEANCES_CREER')) { <button mat-flat-button color="primary" (click)="generer()" [disabled]="!lignes().length"><mat-icon>save</mat-icon> Enregistrer l'échéancier</button> }
      </div>
    </div>
    @if (lignes().length) {
      <div class="kpis" style="margin-top:16px">
        <app-stat-card label="Échéance" [value]="ab(lignes()[0]?.montantTotal)" icon="event" tone="blue"></app-stat-card>
        <app-stat-card label="Total des intérêts" [value]="ab(somme('interets'))" icon="percent" tone="orange"></app-stat-card>
        <app-stat-card label="Coût total" [value]="ab(somme('montantTotal'))" icon="payments" tone="violet"></app-stat-card>
      </div>
      <div class="grid-2-1">
        <app-auto-table [rows]="lignes()" [colonnes]="['numeroEcheance', 'dateEcheance', 'capitalInitial', 'capital', 'interets', 'frais', 'montantTotal', 'soldeRestant']" hauteur="50vh"></app-auto-table>
        <div class="card"><h3 class="card-title">Capital et intérêts</h3>@if (graphe(); as g) {<div class="chart-box"><canvas baseChart type="bar" [data]="g" [options]="opt"></canvas></div>}</div>
      </div>
    }
    <h3 class="card-title" style="margin-top:18px">Échéances enregistrées</h3>
    <app-resource-table table="emprunts_echeances"></app-resource-table>`
})
export class EcheancierPage {
  private api = inject(ApiService);
  auth = inject(AuthService);
  champs: FieldDef[] = [
    { name: 'referenceEmprunt', label: "Référence de l'emprunt", type: 'string', required: true, maxLength: 50 },
    { name: 'sourceFinancementId', label: 'Source de financement (prêteur)', type: 'fk', fk: 'sources_financement' },
    { name: 'capital', label: 'Capital emprunté', type: 'decimal', required: true },
    { name: 'tauxAnnuelPourcent', label: 'Taux annuel (%)', type: 'decimal', required: true },
    { name: 'nombreEcheances', label: "Nombre d'échéances", type: 'int', required: true, defaut: 12 },
    { name: 'periodiciteMois', label: 'Périodicité', type: 'enum', required: true, defaut: 1, options: [{ value: 1, label: 'Mensuelle' }, { value: 3, label: 'Trimestrielle' }, { value: 6, label: 'Semestrielle' }, { value: 12, label: 'Annuelle' }] },
    { name: 'premiereEcheance', label: 'Première échéance', type: 'date', required: true },
    { name: 'methode', label: 'Méthode', type: 'enum', required: true, defaut: 'ANNUITE_CONSTANTE', options: [{ value: 'ANNUITE_CONSTANTE', label: 'Annuités constantes' }, { value: 'AMORTISSEMENT_CONSTANT', label: 'Amortissement constant' }] },
    { name: 'fraisParEcheance', label: 'Frais par échéance', type: 'decimal' },
    { name: 'projetPrevisionId', label: 'Projet de prévision', type: 'fk', fk: 'projets_previsions' },
    { name: 'deviseId', label: 'Devise', type: 'fk', fk: 'devises' }
  ];
  form: FormGroup = buildGroup(this.champs);
  readonly lignes = signal<any[]>([]);
  ab = abreger;
  opt = { ...optionsAxes(false, true) };
  graphe = computed<ChartData<'bar'> | null>(() => {
    const l = this.lignes();
    return l.length ? barres(l.map(x => '#' + x.numeroEcheance), [{ label: 'Capital', data: l.map(x => nombre(x.capital)), couleur: '#2563eb' }, { label: 'Intérêts', data: l.map(x => nombre(x.interets)), couleur: '#d97706' }]) : null;
  });

  corps(): Record<string, unknown> | null {
    if (this.form.invalid) { this.form.markAllAsTouched(); return null; }
    return serialize(this.champs, this.form.getRawValue());
  }

  simuler(): void {
    const c = this.corps();
    if (c) { this.api.post<any[]>('/api/v1/previsions/operations/echeanciers/simuler', c, undefined, true).subscribe(l => this.lignes.set(l ?? [])); }
  }

  generer(): void {
    const c = this.corps();
    if (c) { this.api.post('/api/v1/previsions/operations/echeanciers', c).subscribe(); }
  }

  somme(k: string): number {
    return this.lignes().reduce((a, x) => a + nombre(x[k]), 0);
  }
}
