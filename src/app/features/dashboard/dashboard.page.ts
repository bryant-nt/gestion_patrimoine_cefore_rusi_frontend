import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData } from 'chart.js';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { ContextService } from '../../core/context/context.service';
import { ThemeService } from '../../core/services/theme.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { StatusChipComponent } from '../../shared/components/status-chip.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { abreger } from '../../shared/pipes/montant.pipe';
import { DateFrPipe } from '../../shared/pipes/date-fr.pipe';
import { barres, donut, lignes, moisLibelle, nombre, optionsAxes, optionsDonut } from '../../shared/charts';

/** Tableau de bord de direction : indicateurs et graphiques selon les droits de l'utilisateur. */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [...MATERIAL, RouterLink, BaseChartDirective, PageHeaderComponent, StatCardComponent, StatusChipComponent, EmptyStateComponent, DateFrPipe],
  templateUrl: './dashboard.page.html',
  styles: [`
    .hello { display:flex; justify-content:space-between; align-items:center; gap:16px; padding:22px 24px; border-radius:20px; margin-bottom:18px; color:#fff;
      background:radial-gradient(circle at 85% 20%, rgba(139,92,246,.55), transparent 45%), linear-gradient(120deg, #1d4ed8, #0f1b33); flex-wrap:wrap; }
    .hello h2 { margin:0 0 4px; font-size:1.35rem; } .hello p { margin:0; color:#c7d2fe; }
    .hello .ctxt { display:flex; gap:10px; flex-wrap:wrap; } .hello .ctxt span { background:rgba(255,255,255,.12); border-radius:999px; padding:6px 12px; font-size:.82rem; }
    .liste { display:flex; flex-direction:column; gap:8px; } .ligne { display:flex; align-items:center; gap:10px; padding:10px 12px; border-radius:12px; background:var(--surface-2); }
    .ligne mat-icon { color:var(--accent); } .ligne div { flex:1; min-width:0; display:flex; flex-direction:column; } .ligne small { color:var(--text-muted); font-size:.76rem; }
    .ligne b { font-weight:600; font-size:.88rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .budget-bars { display:flex; flex-direction:column; gap:10px; } .bb-l { display:flex; justify-content:space-between; font-size:.82rem; margin-bottom:4px; }
    .bb { height:10px; border-radius:10px; background:var(--surface-2); overflow:hidden; display:flex; } .bb span { height:100%; }
    .rapides { display:grid; grid-template-columns:repeat(auto-fill, minmax(180px, 1fr)); gap:10px; }
    .rapide { display:flex; gap:10px; align-items:center; padding:12px; border-radius:12px; border:1px solid var(--border); text-decoration:none; color:var(--text); background:var(--surface); }
    .rapide:hover { border-color:var(--accent); } .rapide mat-icon { color:var(--accent); }
    .sec { margin-bottom:16px; }
  `]
})
export class DashboardPage {
  private api = inject(ApiService);
  auth = inject(AuthService);
  ctx = inject(ContextService);
  private theme = inject(ThemeService);
  readonly d = signal<Record<string, any> | null>(null);
  readonly chargement = signal(false);
  readonly kpi = computed(() => this.d()?.['kpi'] ?? {});
  ab = abreger;
  optBar = optionsAxes();
  optBarH = optionsAxes(true);
  optLine = optionsAxes();
  optDonut = optionsDonut();

  readonly chargesProduits = computed<ChartData<'bar'> | null>(() => {
    const l: any[] = this.d()?.['chargesProduitsParMois'] ?? [];
    return l.length ? barres(l.map(x => moisLibelle(x.mois)), [
      { label: 'Produits', data: l.map(x => nombre(x.produits)), couleur: '#059669' },
      { label: 'Charges', data: l.map(x => nombre(x.charges)), couleur: '#dc2626' }]) : null;
  });
  readonly flux = computed<ChartData<'line'> | null>(() => {
    const l: any[] = this.d()?.['fluxTresorerie'] ?? [];
    return l.length ? lignes(l.map(x => moisLibelle(x.mois)), [
      { label: 'Entrées', data: l.map(x => nombre(x.entrees)), couleur: '#2563eb' },
      { label: 'Sorties', data: l.map(x => nombre(x.sorties)), couleur: '#d97706' }]) : null;
  });
  readonly programmes = computed<ChartData<'bar'> | null>(() => {
    const l: any[] = this.d()?.['budgetParProgramme'] ?? [];
    return l.length ? barres(l.map(x => x.programme), [
      { label: 'Dotation', data: l.map(x => nombre(x.dotation)), couleur: '#cbd5e1' },
      { label: 'Engagé', data: l.map(x => nombre(x.engage)), couleur: '#7c3aed' },
      { label: 'Payé', data: l.map(x => nombre(x.paye)), couleur: '#059669' }]) : null;
  });
  readonly charges = computed<ChartData<'doughnut'> | null>(() => {
    const l: any[] = (this.d()?.['repartitionCharges'] ?? []).slice(0, 8);
    return l.length ? donut(l.map(x => `${x.racine} ${x.libelle ?? ''}`.trim()), l.map(x => nombre(x.montant))) : null;
  });
  readonly effectifs = computed<ChartData<'doughnut'> | null>(() => {
    const l: any[] = this.d()?.['effectifParCategorie'] ?? [];
    return l.length ? donut(l.map(x => x.categorie), l.map(x => nombre(x.nombre))) : null;
  });
  readonly masse = computed<ChartData<'line'> | null>(() => {
    const l: any[] = [...(this.d()?.['masseSalarialeParMois'] ?? [])].reverse();
    return l.length ? lignes(l.map(x => x.periode), [
      { label: 'Brut', data: l.map(x => nombre(x.brut)), couleur: '#7c3aed' },
      { label: 'Net', data: l.map(x => nombre(x.net)), couleur: '#0891b2' }]) : null;
  });
  readonly fournisseurs = computed<ChartData<'bar'> | null>(() => {
    const l: any[] = this.d()?.['topFournisseurs'] ?? [];
    return l.length ? barres(l.map(x => x.fournisseur), [{ label: 'Montant facturé', data: l.map(x => nombre(x.montant)), couleur: '#0891b2' }]) : null;
  });
  readonly budget = computed(() => {
    const b = this.kpi()['budget'];
    if (!b) { return null; }
    const dot = nombre(b.dotation);
    const pct = (v: unknown) => dot ? Math.round(nombre(v) / dot * 1000) / 10 : 0;
    return { dotation: dot, engage: nombre(b.engage), liquide: nombre(b.liquide), paye: nombre(b.paye), tEngage: pct(b.engage), tLiquide: pct(b.liquide), tPaye: pct(b.paye) };
  });

  constructor() {
    effect(() => {
      this.ctx.version();
      this.ctx.entiteId();
      this.theme.sombre();
      untracked(() => {
        this.optBar = optionsAxes(); this.optBarH = optionsAxes(true); this.optLine = optionsAxes(); this.optDonut = optionsDonut();
        this.charger();
      });
    });
  }

  charger(): void {
    if (!this.auth.has('DASHBOARD_CONSULTER') || !this.ctx.entiteId()) { return; }
    this.chargement.set(true);
    this.api.get<Record<string, any>>('/api/v1/reporting/tableau-de-bord').subscribe({
      next: r => { this.d.set(r); this.chargement.set(false); }, error: () => this.chargement.set(false)
    });
  }

  salut(): string {
    const h = new Date().getHours();
    return h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  }

  pct(v: number): string {
    return v.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' %';
  }

  n(v: unknown): number {
    return nombre(v);
  }
}
