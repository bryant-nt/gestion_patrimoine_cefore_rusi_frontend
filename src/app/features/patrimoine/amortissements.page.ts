import { Component, ViewChild, inject } from '@angular/core';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { DialogService } from '../../core/services/dialog.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { ResourceTableComponent } from '../crud/resource-table.component';

/** Amortissements : dotations calculées et comptabilisation périodique. */
@Component({
  selector: 'app-amortissements',
  standalone: true,
  imports: [...MATERIAL, PageHeaderComponent, ResourceTableComponent],
  template: `
    <app-page-header title="Amortissements" icon="trending_down" subtitle="Dotations aux amortissements générées par les plans des immobilisations en service"
                     [crumbs]="[{ label: 'Immobilisations', link: '/app/m/patrimoine' }, { label: 'Amortissements' }]">
      @if (auth.has('AMORTISSEMENTS_COMPTABILISER')) { <button mat-flat-button color="primary" (click)="comptabiliser()"><mat-icon>account_balance</mat-icon> Comptabiliser les dotations</button> }
    </app-page-header>
    <app-resource-table #t table="amortissements"></app-resource-table>
    <h3 class="card-title" style="margin-top:18px">Plans d'amortissement</h3>
    <app-resource-table table="plans_amortissement" [taille]="10"></app-resource-table>`
})
export class AmortissementsPage {
  private api = inject(ApiService);
  private dialogs = inject(DialogService);
  auth = inject(AuthService);
  @ViewChild('t') t?: ResourceTableComponent;

  comptabiliser(): void {
    this.dialogs.formulaire<{ jusquAu: string }>({ titre: 'Comptabiliser les dotations', icone: 'account_balance', valider: 'Comptabiliser',
      description: 'Toutes les dotations non comptabilisées jusqu’à la date choisie seront passées en écriture (journal des immobilisations).',
      champs: [{ name: 'jusquAu', label: "Jusqu'au", type: 'date', required: true, defaut: new Date() }] })
      .subscribe(v => this.api.post('/api/v1/patrimoine/operations/dotations/comptabiliser', {}, { jusquAu: v.jusquAu }).subscribe(() => this.t?.charger()));
  }
}
