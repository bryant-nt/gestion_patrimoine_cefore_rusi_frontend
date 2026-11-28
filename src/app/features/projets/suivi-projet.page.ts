import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData } from 'chart.js';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { StatusChipComponent } from '../../shared/components/status-chip.component';
import { AutoTableComponent } from '../../shared/components/auto-table.component';
import { ResourceTableComponent } from '../crud/resource-table.component';
import { abreger } from '../../shared/pipes/montant.pipe';
import { lignes, moisLibelle, nombre, optionsAxes } from '../../shared/charts';

/** Tableau de bord d'un projet : exécution physique et financière, conventions, tranches, dépenses éligibles. */
@Component({
  selector: 'app-suivi-projet',
  standalone: true,
  imports: [...MATERIAL, RouterLink, BaseChartDirective, PageHeaderComponent, StatCardComponent, StatusChipComponent, AutoTableComponent, ResourceTableComponent],
  template: `
    @if (d(); as d) {
      <app-page-header [title]="d.projet.code + ' — ' + d.projet.libelle" icon="rocket_launch"
                       [crumbs]="[{ label: 'Projets & bailleurs', link: '/app/m/projets' }, { label: 'Portefeuille', link: '/app/projets/suivi' }, { label: d.projet.code }]">
        <app-status [value]="d.projet.statut"></app-status>
        <a mat-stroked-button [routerLink]="['/app/r/projets', d.projet.id]"><mat-icon>edit</mat-icon> Fiche projet</a>
      </app-page-header>
      <div class="kpis">
        <app-stat-card label="Budget" [value]="ab(d.financier.budget)" icon="savings" tone="slate"></app-stat-card>
        <app-stat-card label="Exécution financière" [value]="d.financier.tauxExecutionFinanciere + ' %'" icon="payments" tone="blue" [progress]="n(d.financier.tauxExecutionFinanciere)" [sub]="ab(d.financier.depenses) + ' dépensés'"></app-stat-card>
        <app-stat-card label="Exécution physique" [value]="d.tauxExecutionPhysique + ' %'" icon="checklist" tone="green" [progress]="n(d.tauxExecutionPhysique)" [sub]="(d.activites?.length ?? 0) + ' activité(s)'"></app-stat-card>
        <app-stat-card label="Financements mobilisés" [value]="d.financier.tauxMobilisation + ' %'" icon="handshake" tone="violet" [progress]="n(d.financier.tauxMobilisation)" [sub]="ab(d.financier.financementsRecus) + ' / ' + ab(d.financier.financementsConventionnes)"></app-stat-card>
        <app-stat-card label="Trésorerie du projet" [value]="ab(d.financier.tresorerieProjet)" icon="account_balance_wallet" [tone]="n(d.financier.tresorerieProjet) >= 0 ? 'teal' : 'red'"></app-stat-card>
      </div>
      <div class="grid-2-1">
        <div class="card"><h3 class="card-title">Dépenses mensuelles</h3>@if (courbe(); as c) {<div class="chart-box"><canvas baseChart type="line" [data]="c" [options]="opt"></canvas></div>}</div>
        <div class="card"><h3 class="card-title">Dépenses éligibles</h3>
          <dl class="kv"><dt>Total</dt><dd>{{ ab(d.depensesEligibles.total) }}</dd><dt>Éligibles</dt><dd class="pos">{{ ab(d.depensesEligibles.eligible) }}</dd>
            <dt>Non éligibles</dt><dd class="neg">{{ ab(d.depensesEligibles.non_eligible) }}</dd><dt>Remboursées</dt><dd>{{ ab(d.depensesEligibles.rembourse) }}</dd></dl></div>
      </div>
      <mat-tab-group style="margin-top:16px" mat-stretch-tabs="false">
        <mat-tab label="Activités"><div style="padding:14px 0"><app-auto-table [rows]="d.activites" [colonnes]="['code', 'libelle', 'budget_prevu', 'budget_execute', 'cible', 'realisation', 'date_fin_prevue', 'statut']" [totaux]="true"></app-auto-table></div></mat-tab>
        <mat-tab label="Conventions"><div style="padding:14px 0"><app-auto-table [rows]="d.conventions" [colonnes]="['numero_convention', 'libelle', 'bailleur', 'montant_convention', 'recu', 'date_fin', 'statut']" [totaux]="true"></app-auto-table></div></mat-tab>
        <mat-tab label="Tranches de financement"><ng-template matTabContent><div style="padding:14px 0"><app-resource-table table="tranches_financement" [embarque]="true"></app-resource-table></div></ng-template></mat-tab>
        <mat-tab label="Dépenses éligibles"><ng-template matTabContent><div style="padding:14px 0"><app-resource-table table="depenses_eligibles" [fixe]="fixe" [embarque]="true"></app-resource-table></div></ng-template></mat-tab>
        <mat-tab label="Rapports bailleurs"><ng-template matTabContent><div style="padding:14px 0"><app-resource-table table="rapports_bailleurs" [fixe]="fixe" [embarque]="true"></app-resource-table></div></ng-template></mat-tab>
      </mat-tab-group>
    }`,
  styles: [`.kv { display:grid; grid-template-columns:1fr auto; gap:10px 14px; font-size:1rem; } dt { color:var(--text-muted); } dd { margin:0; font-weight:700; text-align:right; }`]
})
export class SuiviProjetPage implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  readonly d = signal<any>(null);
  fixe: Record<string, unknown> = {};
  ab = abreger;
  n = nombre;
  opt = optionsAxes();
  courbe = computed<ChartData<'line'> | null>(() => {
    const l: any[] = this.d()?.depensesParMois ?? [];
    let cumul = 0;
    return l.length ? lignes(l.map(x => moisLibelle(x.mois)), [
      { label: 'Dépenses du mois', data: l.map(x => nombre(x.montant)), couleur: '#2563eb' },
      { label: 'Cumul', data: l.map(x => (cumul += nombre(x.montant))), couleur: '#7c3aed', remplir: false }]) : null;
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.fixe = { projetId: id };
    this.api.get<any>(`/api/v1/projets/suivi/${id}`).subscribe(d => this.d.set(d));
  }
}
