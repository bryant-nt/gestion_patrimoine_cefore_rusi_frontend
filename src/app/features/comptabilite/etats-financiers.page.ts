import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData } from 'chart.js';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { ContextService } from '../../core/context/context.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { MontantPipe, abreger } from '../../shared/pipes/montant.pipe';
import { DateFrPipe, isoDate } from '../../shared/pipes/date-fr.pipe';
import { barres, donut, nombre, optionsAxes, optionsDonut } from '../../shared/charts';

const B = '/api/v1/comptabilite/etats';

/** Bilan et compte de résultat (avec comparatif N-1). */
@Component({
  selector: 'app-etats-financiers',
  standalone: true,
  imports: [FormsModule, ...MATERIAL, BaseChartDirective, PageHeaderComponent, StatCardComponent, MontantPipe, DateFrPipe],
  template: `
    <app-page-header title="États financiers" icon="request_page" subtitle="Bilan et compte de résultat générés à partir des écritures comptabilisées"
                     [crumbs]="[{ label: 'Comptabilité générale', link: '/app/m/comptabilite' }, { label: 'États financiers' }]">
      <mat-form-field subscriptSizing="dynamic" style="width:180px"><mat-label>Arrêté au</mat-label>
        <input matInput [matDatepicker]="dp" [(ngModel)]="dateFin" (dateChange)="charger()"><mat-datepicker-toggle matIconSuffix [for]="dp"></mat-datepicker-toggle><mat-datepicker #dp></mat-datepicker></mat-form-field>
      <button mat-stroked-button (click)="exporter('pdf')"><mat-icon>picture_as_pdf</mat-icon> PDF</button>
      <button mat-stroked-button (click)="exporter('xlsx')"><mat-icon>grid_on</mat-icon> Excel</button>
    </app-page-header>
    @if (chargement()) { <mat-progress-bar mode="indeterminate"></mat-progress-bar> }
    <div class="kpis">
      <app-stat-card label="Total bilan" [value]="ab(bilan()?.totalActif)" icon="balance" tone="blue" [sub]="bilan()?.equilibre ? 'Actif = Passif' : 'Écart ' + ab(bilan()?.ecart)"></app-stat-card>
      <app-stat-card label="Résultat net" [value]="ab(cr()?.resultatNet)" icon="trending_up" [tone]="n(cr()?.resultatNet) >= 0 ? 'green' : 'red'" [trend]="n(cr()?.resultatNet) >= 0 ? 'up' : 'down'" [sub]="n(cr()?.resultatNet) >= 0 ? 'Bénéfice' : 'Perte'"></app-stat-card>
      <app-stat-card label="Résultat d'exploitation" [value]="ab(cr()?.soldes?.resultatExploitation)" icon="factory" tone="violet"></app-stat-card>
      <app-stat-card label="Résultat financier" [value]="ab(cr()?.soldes?.resultatFinancier)" icon="percent" tone="teal"></app-stat-card>
    </div>
    <mat-tab-group [(selectedIndex)]="onglet" (selectedIndexChange)="charger()" mat-stretch-tabs="false" animationDuration="0ms">
      <mat-tab label="Bilan">
        @if (bilan(); as b) {
          <div class="grid-2" style="margin-top:14px">
            <div class="table-scroll"><table class="etat">
              <thead><tr><th>ACTIF</th><th class="num">Brut</th><th class="num">Amort./Dépr.</th><th class="num">Net</th></tr></thead>
              <tbody>@for (l of b.actif; track $index) {<tr><td>{{ l.libelle }}</td><td class="num">{{ l.brut | montant }}</td><td class="num">{{ l.amortissements | montant }}</td><td class="num"><b>{{ l.net | montant }}</b></td></tr>}
                <tr class="total"><td colspan="3">TOTAL ACTIF</td><td class="num">{{ b.totalActif | montant }}</td></tr></tbody></table></div>
            <div class="table-scroll"><table class="etat">
              <thead><tr><th>PASSIF</th><th class="num">Montant</th></tr></thead>
              <tbody>@for (l of b.passif; track $index) {<tr><td>{{ l.libelle }}</td><td class="num"><b>{{ l.net | montant }}</b></td></tr>}
                <tr class="total"><td>TOTAL PASSIF</td><td class="num">{{ b.totalPassif | montant }}</td></tr></tbody></table></div>
          </div>
          <div class="grid-2" style="margin-top:16px">
            <div class="card"><h3 class="card-title">Structure de l'actif</h3>@if (structActif(); as c) {<div class="chart-box"><canvas baseChart type="doughnut" [data]="c" [options]="optD"></canvas></div>}</div>
            <div class="card"><h3 class="card-title">Structure du passif</h3>@if (structPassif(); as c) {<div class="chart-box"><canvas baseChart type="doughnut" [data]="c" [options]="optD"></canvas></div>}</div>
          </div>
        }
      </mat-tab>
      <mat-tab label="Compte de résultat">
        @if (cr(); as c) {
          <div class="grid-2-1" style="margin-top:14px">
            <div class="table-scroll"><table class="etat">
              <thead><tr><th>Code</th><th>Rubrique</th><th class="num">Exercice N</th><th class="num">Exercice N-1</th></tr></thead>
              <tbody>
                @for (s of c.sections; track s.titre) {
                  <tr class="groupe"><td colspan="4">{{ s.titre }}</td></tr>
                  @for (l of s.lignes; track l.code) { <tr><td>{{ l.code }}</td><td>{{ l.libelle }}</td><td class="num">{{ l.montant | montant }}</td><td class="num muted">{{ l.montantN1 | montant }}</td></tr> }
                  <tr class="sous-total"><td colspan="2">Total {{ s.titre.toLowerCase() }}</td><td class="num">{{ s.total | montant }}</td><td class="num">{{ s.totalN1 | montant }}</td></tr>
                }
                <tr class="sous-total"><td colspan="2">Résultat d'exploitation</td><td class="num">{{ c.soldes?.resultatExploitation | montant }}</td><td></td></tr>
                <tr class="sous-total"><td colspan="2">Résultat financier</td><td class="num">{{ c.soldes?.resultatFinancier | montant }}</td><td></td></tr>
                <tr class="sous-total"><td colspan="2">Résultat des activités ordinaires</td><td class="num">{{ c.soldes?.resultatActivitesOrdinaires | montant }}</td><td></td></tr>
                <tr class="sous-total"><td colspan="2">Résultat hors activités ordinaires</td><td class="num">{{ c.soldes?.resultatHAO | montant }}</td><td></td></tr>
                <tr class="total"><td colspan="2">RÉSULTAT NET</td><td class="num">{{ c.resultatNet | montant }}</td><td class="num">{{ c.soldes?.resultatNetN1 | montant }}</td></tr>
              </tbody></table></div>
            <div class="card"><h3 class="card-title">Soldes intermédiaires</h3>@if (soldes(); as s) {<div class="chart-box"><canvas baseChart type="bar" [data]="s" [options]="optB"></canvas></div>}</div>
          </div>
        }
      </mat-tab>
    </mat-tab-group>`
})
export class EtatsFinanciersPage {
  private api = inject(ApiService);
  ctx = inject(ContextService);
  onglet = 0;
  dateFin: Date | null = null;
  readonly bilan = signal<any>(null);
  readonly cr = signal<any>(null);
  readonly chargement = signal(false);
  ab = abreger;
  n = nombre;
  optD = optionsDonut();
  optB = optionsAxes(true);
  structActif = computed<ChartData<'doughnut'> | null>(() => {
    const l: any[] = (this.bilan()?.actif ?? []).filter((x: any) => nombre(x.net) > 0);
    return l.length ? donut(l.map(x => x.libelle), l.map(x => nombre(x.net))) : null;
  });
  structPassif = computed<ChartData<'doughnut'> | null>(() => {
    const l: any[] = (this.bilan()?.passif ?? []).filter((x: any) => nombre(x.net) > 0);
    return l.length ? donut(l.map(x => x.libelle), l.map(x => nombre(x.net))) : null;
  });
  soldes = computed<ChartData<'bar'> | null>(() => {
    const s = this.cr()?.soldes;
    if (!s) { return null; }
    const lib = ['Exploitation', 'Financier', 'Activités ordinaires', 'HAO', 'Résultat net'];
    const v = [s.resultatExploitation, s.resultatFinancier, s.resultatActivitesOrdinaires, s.resultatHAO, s.resultatNet].map(nombre);
    return barres(lib, [{ label: 'Montant', data: v, couleur: '#2563eb' }]);
  });

  constructor() {
    effect(() => {
      this.ctx.version();
      this.ctx.exerciceComptableId();
      untracked(() => { this.bilan.set(null); this.cr.set(null); this.chargerTout(); });
    });
  }

  chargerTout(): void {
    if (!this.ctx.exerciceComptableId()) { return; }
    const p = { exerciceId: this.ctx.exerciceComptableId(), dateFin: isoDate(this.dateFin) };
    this.chargement.set(true);
    this.api.get<any>(`${B}/bilan`, p).subscribe({ next: b => { this.bilan.set(b); this.chargement.set(false); }, error: () => this.chargement.set(false) });
    this.api.get<any>(`${B}/compte-resultat`, p).subscribe({ next: c => this.cr.set(c), error: () => void 0 });
  }

  charger(): void {
    this.chargerTout();
  }

  exporter(format: 'pdf' | 'xlsx'): void {
    const etat = this.onglet === 0 ? 'bilan' : 'compte-resultat';
    this.api.download(`${B}/${etat}/export`, { exerciceId: this.ctx.exerciceComptableId(), dateFin: isoDate(this.dateFin), format }, `${etat}.${format}`, format === 'pdf').subscribe();
  }
}
