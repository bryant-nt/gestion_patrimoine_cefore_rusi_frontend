import { Component, effect, inject, signal, untracked } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { ContextService } from '../../core/context/context.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { FkSelectComponent } from '../../shared/components/fk-select.component';
import { MontantPipe, abreger } from '../../shared/pipes/montant.pipe';

/** État des stocks par entrepôt : quantités, coût moyen, valorisation, alertes de seuil. */
@Component({
  selector: 'app-etat-stocks',
  standalone: true,
  imports: [ReactiveFormsModule, ...MATERIAL, PageHeaderComponent, StatCardComponent, FkSelectComponent, MontantPipe],
  template: `
    <app-page-header title="État des stocks" icon="inventory" subtitle="Quantités disponibles et valorisation au coût moyen pondéré"
                     [crumbs]="[{ label: 'Stocks', link: '/app/m/stocks' }, { label: 'État' }]">
      <app-fk-select [formControl]="entrepot" table="entrepots" label="Entrepôt (tous si vide)" [dense]="true" style="width:260px; display:block"></app-fk-select>
    </app-page-header>
    @if (d(); as d) {
      <div class="kpis">
        <app-stat-card label="Valeur du stock" [value]="ab(d.valeurTotale)" icon="savings" tone="blue"></app-stat-card>
        <app-stat-card label="Références suivies" [value]="d.lignes?.length ?? 0" icon="category" tone="violet"></app-stat-card>
        <app-stat-card label="Articles sous le seuil" [value]="d.articlesSousSeuil" icon="warning" [tone]="d.articlesSousSeuil > 0 ? 'red' : 'green'"></app-stat-card>
      </div>
      <div class="table-scroll" style="max-height:65vh"><table class="etat">
        <thead><tr><th>Entrepôt</th><th>Code</th><th>Désignation</th><th class="num">Quantité</th><th>Unité</th><th class="num">Seuil</th><th class="num">Coût unitaire</th><th class="num">Valeur</th><th></th></tr></thead>
        <tbody>@for (l of d.lignes; track $index) {
          <tr><td>{{ l.entrepot }}</td><td><b>{{ l.code }}</b></td><td>{{ l.designation }}</td><td class="num" [class.neg]="l.alerte"><b>{{ l.quantite | montant: 2 }}</b></td><td>{{ l.unite }}</td>
            <td class="num">{{ l.seuil | montant }}</td><td class="num">{{ l.coutUnitaire | montant }}</td><td class="num">{{ l.valeur | montant }}</td>
            <td>@if (l.alerte) {<span class="pill ko">Réapprovisionner</span>}</td></tr>
        }
          <tr class="total"><td colspan="7">VALEUR TOTALE</td><td class="num">{{ d.valeurTotale | montant }}</td><td></td></tr></tbody></table></div>
    }`
})
export class EtatStocksPage {
  private api = inject(ApiService);
  private ctx = inject(ContextService);
  entrepot = new FormControl<number | null>(null);
  readonly d = signal<any>(null);
  ab = abreger;

  constructor() {
    this.entrepot.valueChanges.subscribe(() => this.charger());
    effect(() => { this.ctx.version(); this.ctx.entiteId(); untracked(() => this.charger()); });
  }

  charger(): void {
    this.api.get<any>('/api/v1/stocks/operations/etat', { entrepotId: this.entrepot.value }).subscribe(d => this.d.set(d));
  }
}
