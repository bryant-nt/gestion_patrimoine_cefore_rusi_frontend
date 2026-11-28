import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData } from 'chart.js';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { ContextService } from '../../core/context/context.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { FkSelectComponent } from '../../shared/components/fk-select.component';
import { MontantPipe, abreger } from '../../shared/pipes/montant.pipe';
import { barres, nombre, optionsAxes } from '../../shared/charts';

/** Situation d'exécution budgétaire : dotation, engagé, liquidé, ordonnancé, payé, disponible par ligne. */
@Component({
  selector: 'app-execution-budgetaire',
  standalone: true,
  imports: [ReactiveFormsModule, ...MATERIAL, BaseChartDirective, PageHeaderComponent, StatCardComponent, FkSelectComponent, MontantPipe],
  template: `
    <app-page-header title="Exécution budgétaire" icon="monitoring" subtitle="Suivi de la chaîne de la dépense par ligne budgétaire"
                     [crumbs]="[{ label: 'Budget & PTBA', link: '/app/m/budget' }, { label: 'Exécution' }]">
      <app-fk-select [formControl]="budget" table="budgets" label="Budget (tous si vide)" [dense]="true" style="width:280px; display:block"></app-fk-select>
      <button mat-stroked-button (click)="exporter('pdf')"><mat-icon>picture_as_pdf</mat-icon> PDF</button>
      <button mat-stroked-button (click)="exporter('xlsx')"><mat-icon>grid_on</mat-icon> Excel</button>
      @if (auth.has('EXECUTIONS_BUDGETAIRES_CONSULTER')) { <button mat-stroked-button (click)="photographier()" matTooltip="Enregistrer un instantané de la situation"><mat-icon>photo_camera</mat-icon> Instantané</button> }
    </app-page-header>
    @if (chargement()) { <mat-progress-bar mode="indeterminate"></mat-progress-bar> }
    @if (d(); as s) {
      <div class="kpis">
        <app-stat-card label="Dotation" [value]="ab(s.dotation)" icon="account_balance" tone="slate"></app-stat-card>
        <app-stat-card label="Engagé" [value]="ab(s.engage)" icon="assignment_turned_in" tone="violet" [progress]="pct(s.engage, s.dotation)" [sub]="pct(s.engage, s.dotation) + ' % de la dotation'"></app-stat-card>
        <app-stat-card label="Liquidé" [value]="ab(s.liquide)" icon="fact_check" tone="blue" [progress]="pct(s.liquide, s.dotation)" [sub]="pct(s.liquide, s.dotation) + ' %'"></app-stat-card>
        <app-stat-card label="Ordonnancé" [value]="ab(s.ordonnance)" icon="description" tone="teal" [progress]="pct(s.ordonnance, s.dotation)" [sub]="pct(s.ordonnance, s.dotation) + ' %'"></app-stat-card>
        <app-stat-card label="Payé" [value]="ab(s.paye)" icon="paid" tone="green" [progress]="pct(s.paye, s.dotation)" [sub]="pct(s.paye, s.dotation) + ' %'"></app-stat-card>
        <app-stat-card label="Disponible" [value]="ab(n(s.dotation) - n(s.engage))" icon="savings" tone="orange"></app-stat-card>
      </div>
      @if (graphe(); as g) { <div class="card" style="margin-bottom:16px"><h3 class="card-title">Exécution des 15 principales lignes</h3><div class="chart-box"><canvas baseChart type="bar" [data]="g" [options]="opt"></canvas></div></div> }
      <div class="table-scroll" style="max-height:60vh"><table class="etat">
        <thead><tr><th>Budget</th><th>Programme</th><th>Ligne</th><th>Libellé</th><th class="num">Dotation</th><th class="num">Engagé</th><th class="num">Liquidé</th><th class="num">Ordonnancé</th><th class="num">Payé</th><th class="num">Disponible</th><th class="num">Taux eng.</th></tr></thead>
        <tbody>@for (l of s.lignes; track l.ligne_budgetaire_id) {
          <tr><td>{{ l.budget_code }}</td><td>{{ l.programme_code }}</td><td><b>{{ l.code }}</b></td><td>{{ l.libelle }}</td><td class="num">{{ l.dotation | montant }}</td>
            <td class="num">{{ l.montant_engage | montant }}</td><td class="num">{{ l.montant_liquide | montant }}</td><td class="num">{{ l.montant_ordonnance | montant }}</td><td class="num">{{ l.montant_paye | montant }}</td>
            <td class="num" [class.neg]="n(l.credit_disponible) < 0">{{ l.credit_disponible | montant }}</td>
            <td class="num"><span class="pill" [class.ko]="n(l.taux_engagement) >= 90" [class.ok]="n(l.taux_engagement) < 90">{{ l.taux_engagement }} %</span></td></tr>
        }
          <tr class="total"><td colspan="4">TOTAL</td><td class="num">{{ s.dotation | montant }}</td><td class="num">{{ s.engage | montant }}</td><td class="num">{{ s.liquide | montant }}</td><td class="num">{{ s.ordonnance | montant }}</td><td class="num">{{ s.paye | montant }}</td><td class="num">{{ n(s.dotation) - n(s.engage) | montant }}</td><td></td></tr>
        </tbody></table></div>
    }`
})
export class ExecutionBudgetairePage {
  private api = inject(ApiService);
  private ctx = inject(ContextService);
  auth = inject(AuthService);
  budget = new FormControl<number | null>(Number(inject(ActivatedRoute).snapshot.queryParamMap.get('budgetId')) || null);
  readonly d = signal<any>(null);
  readonly chargement = signal(false);
  ab = abreger;
  n = nombre;
  opt = optionsAxes(true);
  graphe = computed<ChartData<'bar'> | null>(() => {
    const l: any[] = [...(this.d()?.lignes ?? [])].sort((a, b) => nombre(b.dotation) - nombre(a.dotation)).slice(0, 15);
    return l.length ? barres(l.map(x => x.code), [
      { label: 'Engagé', data: l.map(x => nombre(x.montant_engage)), couleur: '#7c3aed' },
      { label: 'Payé', data: l.map(x => nombre(x.montant_paye)), couleur: '#059669' },
      { label: 'Disponible', data: l.map(x => Math.max(0, nombre(x.credit_disponible))), couleur: '#cbd5e1' }]) : null;
  });

  constructor() {
    this.budget.valueChanges.subscribe(() => this.charger());
    effect(() => { this.ctx.version(); this.ctx.exerciceBudgetaireId(); untracked(() => this.charger()); });
  }

  charger(): void {
    this.chargement.set(true);
    this.api.get<any>('/api/v1/budget/operations/situation', { budgetId: this.budget.value }).subscribe({
      next: d => { this.d.set(d); this.chargement.set(false); }, error: () => this.chargement.set(false)
    });
  }

  pct(a: unknown, b: unknown): number {
    const d = nombre(b);
    return d ? Math.round(nombre(a) / d * 1000) / 10 : 0;
  }

  exporter(format: string): void {
    this.api.download('/api/v1/budget/operations/situation/export', { format, budgetId: this.budget.value }, `execution-budgetaire.${format}`, format === 'pdf').subscribe();
  }

  photographier(): void {
    this.api.post('/api/v1/budget/operations/situation/photographier').subscribe();
  }
}
