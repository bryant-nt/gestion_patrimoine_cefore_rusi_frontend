import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { RowActionService } from '../../core/services/row-action.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { FkSelectComponent } from '../../shared/components/fk-select.component';
import { StatusChipComponent } from '../../shared/components/status-chip.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ResourceTableComponent } from '../crud/resource-table.component';
import { MontantPipe } from '../../shared/pipes/montant.pipe';
import { DateFrPipe } from '../../shared/pipes/date-fr.pipe';

/** Rapprochement bancaire : import du relevé (CSV), rapprochement automatique, appariement manuel, validation. */
@Component({
  selector: 'app-rapprochement',
  standalone: true,
  imports: [FormsModule, RouterLink, ...MATERIAL, PageHeaderComponent, FkSelectComponent, StatusChipComponent, EmptyStateComponent, ResourceTableComponent, MontantPipe, DateFrPipe],
  template: `
    @if (!id) {
      <app-page-header title="Rapprochement bancaire" icon="compare_arrows" subtitle="Importez le relevé de la banque puis lancez le rapprochement automatique (montant, date, référence)"
                       [crumbs]="[{ label: 'Trésorerie', link: '/app/m/tresorerie' }, { label: 'Rapprochement' }]"></app-page-header>
      @if (auth.has('RELEVES_BANCAIRES_IMPORTER')) {
        <div class="card toolbar">
          <app-fk-select [(ngModel)]="compte" table="comptes_bancaires" label="Compte bancaire" [required]="true" [dense]="true" style="width:300px; display:block"></app-fk-select>
          <mat-form-field subscriptSizing="dynamic"><mat-label>Solde initial du relevé</mat-label><input matInput type="number" [(ngModel)]="soldeInitial"></mat-form-field>
          <label class="drop" [class.off]="!compte"><mat-icon>upload_file</mat-icon> Importer le relevé (CSV : date;libellé;référence;débit;crédit)
            <input type="file" accept=".csv,.txt" hidden [disabled]="!compte" (change)="importer($event)"></label>
        </div>
      }
      <h3 class="card-title" style="margin-top:16px">Relevés importés</h3>
      <app-resource-table #rel table="releves_bancaires"></app-resource-table>
      <h3 class="card-title" style="margin-top:16px">Rapprochements</h3>
      <app-resource-table table="rapprochements_bancaires"></app-resource-table>
    } @else {
      <app-page-header title="État de rapprochement" icon="compare_arrows" [crumbs]="[{ label: 'Trésorerie', link: '/app/m/tresorerie' }, { label: 'Rapprochement', link: '/app/tresorerie/rapprochement' }, { label: 'État' }]">
        @if (etat()?.rapprochement; as r) { <app-status [value]="r.statut"></app-status> }
        @if (auth.has('RAPPROCHEMENTS_BANCAIRES_VALIDER') && etat()?.rapprochement?.statut !== 'VALIDE') { <button mat-flat-button color="primary" (click)="valider()"><mat-icon>verified</mat-icon> Valider</button> }
      </app-page-header>
      @if (etat(); as e) {
        <div class="kpis">
          <div class="card"><small class="muted">Solde comptable</small><h2>{{ e.rapprochement.solde_comptable | montant }}</h2></div>
          <div class="card"><small class="muted">Solde bancaire</small><h2>{{ e.rapprochement.solde_bancaire | montant }}</h2></div>
          <div class="card"><small class="muted">Écart</small><h2 [class.neg]="+e.rapprochement.ecart !== 0" [class.pos]="+e.rapprochement.ecart === 0">{{ e.rapprochement.ecart | montant }}</h2></div>
        </div>
        <div class="selection">Sélectionnez une ligne du relevé et une opération interne puis cliquez sur « Apparier ».
          <button mat-flat-button color="primary" [disabled]="!ligneReleve || !operation" (click)="apparier()"><mat-icon>link</mat-icon> Apparier</button></div>
        <div class="grid-2">
          <div class="card"><h3 class="card-title">Relevé non rapproché</h3>
            <table class="etat"><thead><tr><th></th><th>Date</th><th>Libellé</th><th class="num">Débit</th><th class="num">Crédit</th></tr></thead>
              <tbody>@for (l of e.releveNonRapproche; track l.id) {<tr><td><mat-radio-button name="rel" [value]="l.id" (change)="ligneReleve = l.id"></mat-radio-button></td><td>{{ l.date_operation | dateFr }}</td><td>{{ l.libelle }}</td><td class="num">{{ l.debit | montant: 2 : '' }}</td><td class="num">{{ l.credit | montant: 2 : '' }}</td></tr>}</tbody></table>
            @if (!e.releveNonRapproche?.length) { <app-empty icon="done_all" title="Tout le relevé est rapproché"></app-empty> }</div>
          <div class="card"><h3 class="card-title">Opérations internes non rapprochées</h3>
            <table class="etat"><thead><tr><th></th><th>Date</th><th>Libellé</th><th>Sens</th><th class="num">Montant</th></tr></thead>
              <tbody>@for (o of e.operationsNonRapprochees; track o.id) {<tr><td><mat-radio-button name="op" [value]="o.id" (change)="operation = o.id"></mat-radio-button></td><td>{{ o.date_operation | dateFr }}</td><td>{{ o.libelle }}</td><td>{{ o.sens }}</td><td class="num">{{ o.montant | montant }}</td></tr>}</tbody></table>
            @if (!e.operationsNonRapprochees?.length) { <app-empty icon="done_all" title="Aucune opération en attente"></app-empty> }</div>
        </div>
        <div class="card" style="margin-top:16px"><h3 class="card-title">Lignes rapprochées</h3>
          <table class="etat"><thead><tr><th>Date relevé</th><th>Libellé relevé</th><th>Date interne</th><th>Correspondance</th><th class="num">Montant</th><th class="num">Écart</th></tr></thead>
            <tbody>@for (l of e.lignesRapprochees; track l.id) {<tr><td>{{ l.date_releve | dateFr }}</td><td>{{ l.libelle_releve }}</td><td>{{ l.date_interne | dateFr }}</td><td>{{ l.type_correspondance }}</td><td class="num">{{ l.montant_rapproche | montant }}</td><td class="num">{{ l.ecart | montant }}</td></tr>}</tbody></table></div>
      }
    }`,
  styles: [`.drop { display:flex; gap:8px; align-items:center; padding:10px 14px; border:2px dashed var(--border); border-radius:12px; cursor:pointer; color:var(--accent); font-weight:600; }
    .drop.off { opacity:.5; cursor:not-allowed; } .kpis h2 { margin:4px 0 0; font-variant-numeric:tabular-nums; }
    .selection { display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px 14px; margin-bottom:12px; border-radius:12px; background:var(--surface-2); flex-wrap:wrap; }`]
})
export class RapprochementPage implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  auth = inject(AuthService);
  @ViewChild('rel') rel?: ResourceTableComponent;
  id: number | null = null;
  compte: number | null = null;
  soldeInitial: number | null = null;
  ligneReleve: number | null = null;
  operation: number | null = null;
  readonly etat = signal<any>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.id = id ? Number(id) : null;
    if (this.id) { this.charger(); }
  }

  charger(): void {
    this.api.get<any>(`/api/v1/tresorerie/operations/rapprochements/${this.id}`).subscribe(e => this.etat.set(e));
  }

  importer(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const f = input.files?.[0];
    if (!f || !this.compte) { return; }
    const fd = new FormData();
    fd.append('fichier', f);
    this.api.upload<any>('/api/v1/tresorerie/operations/releves/importer', fd, { compteBancaireId: this.compte, soldeInitial: this.soldeInitial }).subscribe({
      next: r => {
        input.value = '';
        this.rel?.charger();
        if (r?.releveId) {
          this.api.post<any>(`/api/v1/tresorerie/operations/releves/${r.releveId}/rapprocher`).subscribe(x => {
            if (x?.rapprochement?.id) { this.router.navigate(['/app/tresorerie/rapprochement', x.rapprochement.id]); }
          });
        }
      }, error: () => input.value = ''
    });
  }

  apparier(): void {
    this.api.post(`/api/v1/tresorerie/operations/rapprochements/${this.id}/manuel`, { releveLigneId: this.ligneReleve, operationBancaireId: this.operation }).subscribe(() => {
      this.ligneReleve = null;
      this.operation = null;
      this.charger();
    });
  }

  valider(): void {
    this.api.post(`/api/v1/tresorerie/operations/rapprochements/${this.id}/valider`).subscribe(() => this.charger());
  }
}
