import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import { ChartData } from 'chart.js';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { AutoTableComponent } from '../../shared/components/auto-table.component';
import { ResourceTableComponent } from '../crud/resource-table.component';
import { barres, nombre, optionsAxes } from '../../shared/charts';

/** Supervision de la sécurité : comptes, connexions des 7 derniers jours, sessions actives, historique des accès. */
@Component({
  selector: 'app-securite',
  standalone: true,
  imports: [...MATERIAL, BaseChartDirective, PageHeaderComponent, StatCardComponent, AutoTableComponent, ResourceTableComponent],
  template: `
    <app-page-header title="Sécurité et accès" icon="security" subtitle="Comptes, connexions et sessions actives"
                     [crumbs]="[{ label: 'Organisation & sécurité', link: '/app/m/organisation' }, { label: 'Sécurité' }]"></app-page-header>
    <div class="kpis">
      @for (s of resume()?.utilisateurs || []; track s.statut) { <app-stat-card [label]="'Comptes ' + s.statut.toLowerCase()" [value]="s.nombre" icon="person" [tone]="s.statut === 'ACTIF' ? 'green' : s.statut === 'BLOQUE' ? 'red' : 'slate'"></app-stat-card> }
      <app-stat-card label="Sessions actives" [value]="sessions().length" icon="devices" tone="blue"></app-stat-card>
    </div>
    <div class="grid-2-1">
      <div class="card"><h3 class="card-title">Sessions actives</h3><app-auto-table [rows]="sessions()" [colonnes]="['nom_utilisateur', 'utilisateur', 'adresse_ip', 'date_connexion', 'date_expiration']" hauteur="40vh"></app-auto-table></div>
      <div class="card"><h3 class="card-title">Connexions (7 jours)</h3>@if (graphe(); as g) {<div class="chart-box"><canvas baseChart type="bar" [data]="g" [options]="opt"></canvas></div>}</div>
    </div>
    @if (auth.has('HISTORIQUE_ACCES_CONSULTER')) { <h3 class="card-title" style="margin-top:18px">Historique des accès</h3><app-resource-table table="historique_acces" [taille]="10"></app-resource-table> }`
})
export class SecuritePage implements OnInit {
  private api = inject(ApiService);
  auth = inject(AuthService);
  readonly resume = signal<any>(null);
  readonly sessions = signal<any[]>([]);
  opt = { ...optionsAxes(false, true) };
  graphe = computed<ChartData<'bar'> | null>(() => {
    const l: any[] = this.resume()?.connexions7j ?? [];
    return l.length ? barres(l.map(x => String(x.jour).slice(5, 10)), [{ label: 'Réussies', data: l.map(x => nombre(x.succes)), couleur: '#059669' }, { label: 'Échecs', data: l.map(x => nombre(x.echecs)), couleur: '#dc2626' }]) : null;
  });

  ngOnInit(): void {
    if (this.auth.has('UTILISATEURS_CONSULTER')) { this.api.get<any>('/api/v1/organisation/administration/resume').subscribe(r => this.resume.set(r)); }
    if (this.auth.has('SESSIONS_UTILISATEURS_CONSULTER')) { this.api.get<any[]>('/api/v1/organisation/administration/sessions').subscribe(s => this.sessions.set(s ?? [])); }
  }
}
