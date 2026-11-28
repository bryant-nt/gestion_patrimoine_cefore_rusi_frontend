import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData } from 'chart.js';
import { RouterLink } from '@angular/router';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { ContextService } from '../../core/context/context.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { StatusChipComponent } from '../../shared/components/status-chip.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { abreger } from '../../shared/pipes/montant.pipe';
import { DateFrPipe } from '../../shared/pipes/date-fr.pipe';
import { barres, nombre, optionsAxes } from '../../shared/charts';

/** Portefeuille de projets : budget, dépenses et taux d'exécution de chaque projet. */
@Component({
  selector: 'app-portefeuille',
  standalone: true,
  imports: [RouterLink, ...MATERIAL, BaseChartDirective, PageHeaderComponent, StatCardComponent, StatusChipComponent, EmptyStateComponent, DateFrPipe],
  template: `
    <app-page-header title="Portefeuille de projets" icon="rocket_launch" subtitle="Exécution financière des projets et financements des bailleurs"
                     [crumbs]="[{ label: 'Projets & bailleurs', link: '/app/m/projets' }, { label: 'Portefeuille' }]">
      <a mat-flat-button color="primary" routerLink="/app/r/projets"><mat-icon>list</mat-icon> Gérer les projets</a>
    </app-page-header>
    <div class="kpis">
      <app-stat-card label="Projets" [value]="liste().length" icon="rocket_launch" tone="blue"></app-stat-card>
      <app-stat-card label="Budget total" [value]="ab(total('budget'))" icon="savings" tone="violet"></app-stat-card>
      <app-stat-card label="Dépenses" [value]="ab(total('depenses'))" icon="payments" tone="orange" [progress]="taux(total('depenses'), total('budget'))" [sub]="taux(total('depenses'), total('budget')) + ' % exécuté'"></app-stat-card>
    </div>
    @if (graphe(); as g) { <div class="card" style="margin-bottom:16px"><h3 class="card-title">Budget et dépenses par projet</h3><div class="chart-box"><canvas baseChart type="bar" [data]="g" [options]="opt"></canvas></div></div> }
    <div class="projets">
      @for (p of liste(); track p.id) {
        <button class="projet card" (click)="ouvrir(p)">
          <div class="p-top"><b>{{ p.code }}</b><app-status [value]="p.statut"></app-status></div>
          <div class="p-lib">{{ p.libelle }}</div>
          <div class="p-dates">{{ p.date_debut | dateFr }} → {{ p.date_fin_prevue | dateFr }}</div>
          <div class="p-bar"><span [style.width.%]="min(taux(p.depenses, p.budget))"></span></div>
          <div class="p-chiffres"><span>{{ ab(p.depenses) }} / {{ ab(p.budget) }}</span><b>{{ taux(p.depenses, p.budget) }} %</b></div>
        </button>
      } @empty { <app-empty icon="rocket_launch" title="Aucun projet" text="Créez vos projets et leurs conventions de financement."></app-empty> }
    </div>`,
  styles: [`.projets { display:grid; grid-template-columns:repeat(auto-fill, minmax(300px, 1fr)); gap:14px; }
    .projet { text-align:left; cursor:pointer; font:inherit; color:inherit; display:flex; flex-direction:column; gap:6px; transition:transform .15s; } .projet:hover { transform:translateY(-2px); box-shadow:var(--shadow-lg); }
    .p-top { display:flex; justify-content:space-between; align-items:center; } .p-top b { color:var(--accent); } .p-lib { font-weight:600; color:var(--text-strong); }
    .p-dates { color:var(--text-muted); font-size:.8rem; } .p-bar { height:8px; border-radius:8px; background:var(--surface-2); overflow:hidden; } .p-bar span { display:block; height:100%; background:linear-gradient(90deg, #2563eb, #7c3aed); }
    .p-chiffres { display:flex; justify-content:space-between; font-size:.84rem; color:var(--text-muted); }`]
})
export class PortefeuillePage {
  private api = inject(ApiService);
  private ctx = inject(ContextService);
  private router = inject(Router);
  readonly liste = signal<any[]>([]);
  ab = abreger;
  opt = optionsAxes();
  graphe = computed<ChartData<'bar'> | null>(() => {
    const l = this.liste().slice(0, 12);
    return l.length ? barres(l.map(x => x.code), [{ label: 'Budget', data: l.map(x => nombre(x.budget)), couleur: '#cbd5e1' }, { label: 'Dépenses', data: l.map(x => nombre(x.depenses)), couleur: '#2563eb' }]) : null;
  });

  constructor() {
    effect(() => { this.ctx.version(); this.ctx.entiteId(); untracked(() => this.api.get<any[]>('/api/v1/projets/suivi').subscribe(l => this.liste.set(l ?? []))); });
  }

  total(k: string): number {
    return this.liste().reduce((a, x) => a + nombre(x[k]), 0);
  }

  taux(a: unknown, b: unknown): number {
    const d = nombre(b);
    return d ? Math.round(nombre(a) / d * 1000) / 10 : 0;
  }

  min(v: number): number {
    return Math.min(100, v);
  }

  ouvrir(p: any): void {
    this.router.navigate(['/app/projets/suivi', p.id]);
  }
}
