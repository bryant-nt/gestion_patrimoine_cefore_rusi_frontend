import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData } from 'chart.js';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { RowActionService } from '../../core/services/row-action.service';
import { ROW_ACTIONS } from '../../core/metadata/row-actions';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { StatusChipComponent } from '../../shared/components/status-chip.component';
import { AutoTableComponent } from '../../shared/components/auto-table.component';
import { abreger } from '../../shared/pipes/montant.pipe';
import { donut, nombre, optionsDonut } from '../../shared/charts';

/** Récapitulatif d'un lot de paie : bulletins, totaux par rubrique, anomalies, cycle calcul → validation → comptabilisation → paiement. */
@Component({
  selector: 'app-lot-paie',
  standalone: true,
  imports: [...MATERIAL, BaseChartDirective, PageHeaderComponent, StatCardComponent, StatusChipComponent, AutoTableComponent],
  template: `
    <app-page-header [title]="'Lot de paie ' + (r()?.lot?.code_lot || r()?.lot?.numero_lot || '')" icon="request_quote"
                     [crumbs]="[{ label: 'Paie', link: '/app/m/paie' }, { label: 'Lots', link: '/app/r/lots_paie' }, { label: 'Récapitulatif' }]">
      @if (r()?.lot; as l) { <app-status [value]="l.statut"></app-status> }
      @for (a of actions(); track a.cle) {
        @if (a.cle !== 'recap') { <button mat-stroked-button (click)="lancer(a)"><mat-icon>{{ a.icone }}</mat-icon> {{ a.libelle }}</button> }
      }
    </app-page-header>
    @if (r(); as d) {
      <div class="kpis">
        <app-stat-card label="Bulletins" [value]="d.bulletins?.length ?? 0" icon="description" tone="blue"></app-stat-card>
        <app-stat-card label="Masse brute" [value]="ab(somme('salaire_brut'))" icon="payments" tone="violet"></app-stat-card>
        <app-stat-card label="Cotisations salariales" [value]="ab(somme('total_cotisations_salariales'))" icon="health_and_safety" tone="teal"></app-stat-card>
        <app-stat-card label="IPR" [value]="ab(somme('total_impots'))" icon="gavel" tone="orange"></app-stat-card>
        <app-stat-card label="Net à payer" [value]="ab(somme('salaire_net'))" icon="account_balance_wallet" tone="green"></app-stat-card>
      </div>
      @if (d.anomalies?.length) {
        <div class="card anomalies"><h3 class="card-title">Anomalies de calcul ({{ d.anomalies.length }})</h3>
          @for (a of d.anomalies; track $index) { <div><mat-icon>error</mat-icon> <b>{{ a.matricule }} {{ a.nom }}</b> — {{ a.message_erreur }}</div> }</div>
      }
      <div class="grid-2-1">
        <div class="card"><h3 class="card-title">Bulletins</h3>
          <app-auto-table [rows]="d.bulletins" [colonnes]="['numero_bulletin', 'matricule', 'employe', 'salaire_base', 'salaire_brut', 'total_cotisations_salariales', 'total_impots', 'total_autres_retenues', 'salaire_net', 'statut']"
                          [totaux]="true" hauteur="60vh" [cliquable]="true" (ligne)="bulletin($event)"></app-auto-table></div>
        <div class="card"><h3 class="card-title">Répartition des gains</h3>@if (gains(); as g) {<div class="chart-box"><canvas baseChart type="doughnut" [data]="g" [options]="optD"></canvas></div>}
          <h3 class="card-title" style="margin-top:14px">Totaux par rubrique</h3>
          <app-auto-table [rows]="d.parRubrique" [colonnes]="['code_rubrique', 'libelle', 'nature', 'total']" hauteur="40vh"></app-auto-table></div>
      </div>
    }`,
  styles: [`.anomalies { margin-bottom:16px; background:#fef2f2; border-color:#fecaca; color:#991b1b; } .anomalies div { display:flex; gap:6px; align-items:center; padding:3px 0; }`]
})
export class LotPaiePage implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private actionsSrv = inject(RowActionService);
  auth = inject(AuthService);
  id = 0;
  readonly r = signal<any>(null);
  ab = abreger;
  optD = optionsDonut();
  actions = computed(() => this.actionsSrv.pour('lots_paie', this.r()?.lot ?? null));
  gains = computed<ChartData<'doughnut'> | null>(() => {
    const l: any[] = (this.r()?.parRubrique ?? []).filter((x: any) => x.nature === 'GAIN').slice(0, 8);
    return l.length ? donut(l.map(x => x.libelle), l.map(x => nombre(x.total))) : null;
  });

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.charger();
  }

  charger(): void {
    this.api.get<any>(`/api/v1/paie/operations/lots/${this.id}/recapitulatif`).subscribe(r => this.r.set(r));
  }

  somme(cle: string): number {
    return (this.r()?.bulletins ?? []).reduce((a: number, b: any) => a + nombre(b[cle]), 0);
  }

  lancer(a: (typeof ROW_ACTIONS)['lots_paie'][number]): void {
    this.actionsSrv.executer(a, this.r().lot).subscribe(() => this.charger());
  }

  bulletin(b: any): void {
    if (this.auth.has('BULLETINS_PAIE_IMPRIMER')) {
      this.api.download(`/api/v1/paie/operations/bulletins/${b.id}/pdf`, undefined, `bulletin-${b.numero_bulletin}.pdf`, true).subscribe();
    } else {
      this.router.navigate(['/app/r/bulletins_paie', b.id]);
    }
  }
}
