import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData } from 'chart.js';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { AutoTableComponent } from '../../shared/components/auto-table.component';
import { abreger } from '../../shared/pipes/montant.pipe';
import { barres, nombre, optionsAxes } from '../../shared/charts';

/** Rentabilité d'un projet d'investissement : VAN, TRI, indice de profitabilité, délai de récupération. */
@Component({
  selector: 'app-synthese',
  standalone: true,
  imports: [FormsModule, RouterLink, ...MATERIAL, BaseChartDirective, PageHeaderComponent, StatCardComponent, AutoTableComponent],
  template: `
    <app-page-header [title]="'Rentabilité — ' + (s()?.projet || '')" icon="query_stats" subtitle="Flux nets annuels issus du plan de trésorerie prévisionnel"
                     [crumbs]="[{ label: 'Prévisions', link: '/app/m/previsions' }, { label: 'Projets', link: '/app/r/projets_previsions' }, { label: 'Synthèse' }]">
      <mat-form-field subscriptSizing="dynamic" style="width:180px"><mat-label>Taux d'actualisation (%)</mat-label><input matInput type="number" [(ngModel)]="taux" (change)="charger()"></mat-form-field>
      <button mat-stroked-button (click)="recalculer()"><mat-icon>calculate</mat-icon> Recalculer les totaux</button>
    </app-page-header>
    @if (s(); as s) {
      <div class="kpis">
        <app-stat-card label="Investissement initial" [value]="ab(s.investissementInitial)" icon="construction" tone="slate"></app-stat-card>
        <app-stat-card label="VAN" [value]="ab(s.van)" icon="trending_up" [tone]="n(s.van) >= 0 ? 'green' : 'red'" [sub]="s.decision === 'RENTABLE' ? 'Projet rentable' : 'Projet non rentable'" [trend]="n(s.van) >= 0 ? 'up' : 'down'"></app-stat-card>
        <app-stat-card label="TRI" [value]="s.tri !== null ? s.tri + ' %' : 'n/d'" icon="percent" tone="violet"></app-stat-card>
        <app-stat-card label="Indice de profitabilité" [value]="s.indiceProfitabilite ?? 'n/d'" icon="speed" tone="blue"></app-stat-card>
        <app-stat-card label="Délai de récupération" [value]="s.delaiRecuperationAnnees ? s.delaiRecuperationAnnees + ' an(s)' : 'au-delà'" icon="hourglass_bottom" tone="orange"></app-stat-card>
      </div>
      <div class="grid-2-1">
        <app-auto-table [rows]="s.flux" [colonnes]="['annee', 'encaissements', 'decaissements', 'fluxNet']" [totaux]="true"></app-auto-table>
        <div class="card"><h3 class="card-title">Flux nets</h3>@if (graphe(); as g) {<div class="chart-box"><canvas baseChart type="bar" [data]="g" [options]="opt"></canvas></div>}</div>
      </div>
    }`
})
export class SynthesePage implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  id = 0;
  taux = 10;
  readonly s = signal<any>(null);
  ab = abreger;
  n = nombre;
  opt = optionsAxes();
  graphe = computed<ChartData<'bar'> | null>(() => {
    const l: any[] = this.s()?.flux ?? [];
    return l.length ? barres(l.map(x => String(x.annee)), [{ label: 'Encaissements', data: l.map(x => nombre(x.encaissements)), couleur: '#059669' },
      { label: 'Décaissements', data: l.map(x => nombre(x.decaissements)), couleur: '#dc2626' }, { label: 'Flux net', data: l.map(x => nombre(x.fluxNet)), couleur: '#2563eb' }]) : null;
  });

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.charger();
  }

  charger(): void {
    this.api.get<any>(`/api/v1/previsions/operations/projets/${this.id}/synthese`, { taux: this.taux }).subscribe(s => this.s.set(s));
  }

  recalculer(): void {
    this.api.post(`/api/v1/previsions/operations/projets/${this.id}/recalculer`).subscribe(() => this.charger());
  }
}
