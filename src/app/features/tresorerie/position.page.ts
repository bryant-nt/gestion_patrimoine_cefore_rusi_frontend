import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData } from 'chart.js';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { ContextService } from '../../core/context/context.service';
import { DialogService } from '../../core/services/dialog.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { ResourceTableComponent } from '../crud/resource-table.component';
import { MontantPipe, abreger } from '../../shared/pipes/montant.pipe';
import { donut, nombre, optionsDonut } from '../../shared/charts';
import { FieldDef } from '../../shared/components/dynamic-form';

/** Position de trésorerie : soldes bancaires et caisses, ouverture / fermeture de caisse, encaissements, décaissements, virements. */
@Component({
  selector: 'app-position-tresorerie',
  standalone: true,
  imports: [...MATERIAL, RouterLink, BaseChartDirective, PageHeaderComponent, StatCardComponent, ResourceTableComponent, MontantPipe],
  template: `
    <app-page-header title="Position de trésorerie" icon="account_balance_wallet" subtitle="Soldes en temps réel des comptes bancaires et des caisses"
                     [crumbs]="[{ label: 'Trésorerie', link: '/app/m/tresorerie' }, { label: 'Position' }]">
    </app-page-header>
    @if (p(); as p) {
      <div class="card" style="margin-bottom:16px;display:flex;gap:12px;align-items:center">
        <mat-icon style="color:var(--accent)">info</mat-icon>
        <div>La trésorerie est <b>alimentée automatiquement par la comptabilité générale</b> : chaque pièce comptabilisée sur un compte de banque (56x)
          ou de caisse (57x) apparaît ici, sans saisie. Les soldes partent du solde initial de chaque compte bancaire et de chaque caisse.</div>
      </div>
      @for (cp of p.comptesPartages ?? []; track cp.numero_compte) {
        <div class="card" style="margin-bottom:16px;border-left:4px solid #e0a030">
          ⚠️ Le compte comptable <b>{{ cp.numero_compte }}</b> est utilisé par plusieurs comptes bancaires ({{ cp.comptes }}).
          Donnez à chaque compte bancaire son propre compte comptable (ex. 56111, 56112…) pour que chaque banque ait son solde exact.
        </div>
      }
      <div class="kpis">
        <app-stat-card label="Trésorerie totale" [value]="ab(p.total)" [unit]="ctx.deviseBase()" icon="account_balance_wallet" tone="blue"></app-stat-card>
        <app-stat-card label="Banques" [value]="ab(somme(p.banques))" icon="account_balance" tone="violet" [sub]="(p.banques?.length ?? 0) + ' compte(s)'"></app-stat-card>
        <app-stat-card label="Caisses" [value]="ab(somme(p.caisses))" icon="point_of_sale" tone="teal" [sub]="(p.caisses?.length ?? 0) + ' caisse(s)'"></app-stat-card>
        <app-stat-card label="Ordres à payer" [value]="ab(p.ordresAPayer?.montant)" icon="pending_actions" tone="orange" [sub]="p.ordresAPayer?.nombre + ' ordre(s)'" link="/app/r/ordres_paiement"></app-stat-card>
      </div>
      <div class="grid-2-1">
        <div>
          <div class="card" style="margin-bottom:16px">
            <h3 class="card-title">Comptes bancaires</h3>
            <table class="etat"><thead><tr><th>Code</th><th>Compte</th><th>Banque</th><th>N°</th><th class="num">Solde</th></tr></thead>
              <tbody>@for (b of p.banques; track b.id) {<tr><td><b>{{ b.code }}</b></td><td>{{ b.libelle }}</td><td>{{ b.banque }}</td><td class="muted">{{ b.numero_masque }}</td><td class="num" [class.neg]="n(b.solde) < 0"><b>{{ b.solde | montant }}</b> {{ b.devise }}@if (b.horsTotal) {<br><small class="muted">sans taux de change : non compté dans le total</small>} @else if (b.soldeDeviseBase !== null && b.soldeDeviseBase !== undefined && n(b.soldeDeviseBase) !== n(b.solde)) {<br><small class="muted">≈ {{ b.soldeDeviseBase | montant }} {{ ctx.deviseBase() }}</small>}</td></tr>}</tbody></table>
          </div>
          <div class="card">
            <h3 class="card-title">Caisses</h3>
            <table class="etat"><thead><tr><th>Code</th><th>Caisse</th><th></th><th class="num">Plafond</th><th class="num">Solde</th><th></th></tr></thead>
              <tbody>@for (c of p.caisses; track c.id) {
                <tr><td><b>{{ c.code }}</b></td><td>{{ c.libelle }}</td><td></td>
                  <td class="num">{{ c.plafond | montant }}</td><td class="num" [class.neg]="n(c.plafond) > 0 && n(c.solde) > n(c.plafond)"><b>{{ c.solde | montant }}</b> {{ c.devise }}</td>
                  <td></td></tr>
              }</tbody></table>
          </div>
        </div>
        <div class="card"><h3 class="card-title">Répartition</h3>@if (repartition(); as r) {<div class="chart-box"><canvas baseChart type="doughnut" [data]="r" [options]="optD"></canvas></div>}</div>
      </div>
      <h3 class="card-title" style="margin-top:20px">Derniers mouvements</h3>
      <app-resource-table table="mouvements_tresorerie" [taille]="10"></app-resource-table>
    }`
})
export class PositionTresoreriePage {
  private api = inject(ApiService);
  private dialogs = inject(DialogService);
  ctx = inject(ContextService);
  auth = inject(AuthService);
  readonly p = signal<any>(null);
  ab = abreger;
  n = nombre;
  optD = optionsDonut();
  ouvertes = computed(() => (this.p()?.caisses ?? []).filter((c: any) => nombre(c.ouverte) > 0).length);
  repartition = computed<ChartData<'doughnut'> | null>(() => {
    const l = [...(this.p()?.banques ?? []), ...(this.p()?.caisses ?? [])].filter((x: any) => !x.horsTotal && nombre(x.soldeDeviseBase ?? x.solde) > 0);
    return l.length ? donut(l.map((x: any) => x.libelle), l.map((x: any) => nombre(x.soldeDeviseBase ?? x.solde))) : null;
  });

  constructor() {
    effect(() => { this.ctx.version(); this.ctx.entiteId(); untracked(() => this.charger()); });
  }

  charger(): void {
    this.api.get<any>('/api/v1/tresorerie/operations/position').subscribe(p => this.p.set(p));
  }

  somme(l: any[]): number {
    return (l ?? []).reduce((a, x) => a + (x.horsTotal ? 0 : nombre(x.soldeDeviseBase ?? x.solde)), 0);
  }

  operation(type: 'ENCAISSEMENT' | 'DECAISSEMENT' | 'VIREMENT'): void {
    const champs: FieldDef[] = [
      { name: 'date', label: 'Date', type: 'date', required: true, defaut: new Date() },
      { name: 'montant', label: 'Montant', type: 'decimal', required: true, min: 0.01 },
      { name: 'libelle', label: 'Libellé', type: 'string', required: true, maxLength: 255, largeur: 'full' },
      { name: 'compteBancaireId', label: type === 'VIREMENT' ? 'Depuis le compte bancaire' : 'Compte bancaire', type: 'fk', fk: 'comptes_bancaires' },
      { name: 'caisseId', label: type === 'VIREMENT' ? 'ou depuis la caisse' : 'ou caisse', type: 'fk', fk: 'caisses' }
    ];
    if (type === 'VIREMENT') {
      champs.push({ name: 'destinationCompteBancaireId', label: 'Vers le compte bancaire', type: 'fk', fk: 'comptes_bancaires' },
        { name: 'destinationCaisseId', label: 'ou vers la caisse', type: 'fk', fk: 'caisses' });
    } else {
      champs.push({ name: 'compteContrepartieId', label: 'Compte de contrepartie', type: 'fk', fk: 'comptes_comptables', hint: 'Vide = compte par défaut paramétré' },
        { name: 'tiersId', label: 'Tiers', type: 'fk', fk: 'tiers' });
    }
    champs.push({ name: 'reference', label: 'Référence', type: 'string', maxLength: 100 });
    const titres = { ENCAISSEMENT: 'Encaissement divers', DECAISSEMENT: 'Décaissement divers', VIREMENT: 'Virement interne' };
    this.dialogs.formulaire<any>({ titre: titres[type], champs, icone: 'payments', description: 'La pièce comptable est générée et comptabilisée automatiquement.', valider: 'Enregistrer' })
      .subscribe(v => this.api.post('/api/v1/tresorerie/operations/mouvements', { ...v, type }).subscribe(() => this.charger()));
  }

  ouvrir(c: any): void {
    this.dialogs.formulaire<any>({ titre: `Ouvrir la caisse ${c.code}`, icone: 'lock_open', valider: 'Ouvrir', champs: [
      { name: 'montant', label: 'Fonds de caisse', type: 'decimal' }, { name: 'observations', label: 'Observations', type: 'text' }] })
      .subscribe(v => this.api.post(`/api/v1/tresorerie/operations/caisses/${c.id}/ouvrir`, v).subscribe(() => this.charger()));
  }

  fermer(c: any): void {
    this.dialogs.formulaire<any>({ titre: `Arrêté de la caisse ${c.code}`, icone: 'lock', valider: 'Fermer la caisse',
      description: `Solde théorique : ${abreger(c.solde)}. Un écart éventuel est comptabilisé automatiquement.`, champs: [
        { name: 'montant', label: 'Solde physique compté', type: 'decimal', required: true }, { name: 'observations', label: "Motif de l'écart", type: 'text' }] })
      .subscribe(v => this.api.post(`/api/v1/tresorerie/operations/ouvertures/${c.ouverture_id}/fermer`, v).subscribe(() => this.charger()));
  }
}
