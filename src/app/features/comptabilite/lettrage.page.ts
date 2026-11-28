import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { ContextService } from '../../core/context/context.service';
import { DialogService } from '../../core/services/dialog.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { FkSelectComponent } from '../../shared/components/fk-select.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { MontantPipe, abreger } from '../../shared/pipes/montant.pipe';
import { DateFrPipe } from '../../shared/pipes/date-fr.pipe';

/** Interrogation et lettrage des comptes de tiers (manuel ou automatique). */
@Component({
  selector: 'app-lettrage',
  standalone: true,
  imports: [ReactiveFormsModule, ...MATERIAL, PageHeaderComponent, FkSelectComponent, EmptyStateComponent, StatCardComponent, MontantPipe, DateFrPipe],
  template: `
    <app-page-header title="Interrogation et lettrage" icon="link" subtitle="Rapprochez factures et règlements : sélectionnez des lignes dont la somme est nulle puis lettrez."
                     [crumbs]="[{ label: 'Comptabilité générale', link: '/app/m/comptabilite' }, { label: 'Lettrage' }]"></app-page-header>
    <form class="card toolbar" [formGroup]="f" (ngSubmit)="charger()">
      <app-fk-select formControlName="compteId" table="comptes_comptables" label="Compte" [required]="true" style="width:300px" [dense]="true"></app-fk-select>
      <app-fk-select formControlName="tiersId" table="tiers" label="Tiers" style="width:260px" [dense]="true"></app-fk-select>
      <mat-form-field subscriptSizing="dynamic"><mat-label>Lignes</mat-label><mat-select formControlName="lettrage">
        <mat-option value="NON_LETTREES">Non lettrées</mat-option><mat-option value="LETTREES">Lettrées</mat-option><mat-option value="">Toutes</mat-option></mat-select></mat-form-field>
      <button mat-flat-button color="primary" [disabled]="!f.value.compteId"><mat-icon>search</mat-icon> Interroger</button>
      @if (auth.has('LETTRAGES_LETTRER')) { <button mat-stroked-button type="button" (click)="automatique()" [disabled]="!f.value.compteId"><mat-icon>auto_fix_high</mat-icon> Lettrage automatique</button> }
    </form>
    @if (data(); as d) {
      <div class="kpis" style="margin-top:14px">
        <app-stat-card label="Total débit" [value]="ab(d.totalDebit)" icon="add_circle" tone="blue"></app-stat-card>
        <app-stat-card label="Total crédit" [value]="ab(d.totalCredit)" icon="remove_circle" tone="violet"></app-stat-card>
        <app-stat-card label="Solde" [value]="ab(d.solde)" icon="balance" tone="slate"></app-stat-card>
        <app-stat-card label="Solde non lettré" [value]="ab(d.soldeNonLettre)" icon="link_off" tone="orange"></app-stat-card>
      </div>
      <div class="selection" [class.ok]="selection().size > 1 && sommeSelection() === 0">
        <span><b>{{ selection().size }}</b> ligne(s) sélectionnée(s) · solde de la sélection : <b>{{ sommeSelection() | montant }}</b></span>
        @if (auth.has('LETTRAGES_LETTRER')) { <button mat-flat-button color="primary" [disabled]="selection().size < 2" (click)="lettrer()"><mat-icon>link</mat-icon> Lettrer la sélection</button> }
      </div>
      <div class="table-scroll" style="max-height:calc(100vh - 420px)"><table class="etat">
        <thead><tr><th></th><th>Date</th><th>Jnl</th><th>Pièce</th><th>Libellé</th><th>Tiers</th><th>Échéance</th><th>Lettre</th><th class="num">Débit</th><th class="num">Crédit</th><th class="num">Solde</th><th></th></tr></thead>
        <tbody>
          @for (l of d.lignes; track l.ligne_id) {
            <tr><td>@if (!l.code_lettrage) {<mat-checkbox [checked]="selection().has(l.ligne_id)" (change)="basculer(l)"></mat-checkbox>}</td>
              <td>{{ l.date_comptable | dateFr }}</td><td>{{ l.journal_code }}</td><td>{{ l.numero_piece }}</td><td>{{ l.libelle }}</td><td>{{ l.tiers_nom }}</td><td>{{ l.date_echeance | dateFr }}</td>
              <td><b class="pos">{{ l.code_lettrage }}</b></td><td class="num">{{ l.debit | montant: 2 : '' }}</td><td class="num">{{ l.credit | montant: 2 : '' }}</td><td class="num">{{ l.solde | montant }}</td>
              <td>@if (l.code_lettrage && auth.has('LETTRAGES_DELETTRER')) {<button mat-icon-button (click)="delettrer(l)" matTooltip="Délettrer"><mat-icon>link_off</mat-icon></button>}</td></tr>
          }
        </tbody></table>
        @if (!d.lignes?.length) { <app-empty icon="link" title="Aucune ligne"></app-empty> }
      </div>
    }`,
  styles: [`.toolbar app-fk-select { display:block; } .selection { display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px 14px; margin:10px 0; border-radius:12px; background:var(--surface-2); flex-wrap:wrap; }
    .selection.ok { background:#dcfce7; color:#065f46; }`]
})
export class LettragePage {
  private api = inject(ApiService);
  private ctx = inject(ContextService);
  private dialogs = inject(DialogService);
  auth = inject(AuthService);
  ab = abreger;
  f = new FormGroup({ compteId: new FormControl<number | null>(null), tiersId: new FormControl<number | null>(null), lettrage: new FormControl('NON_LETTREES') });
  readonly data = signal<any>(null);
  readonly selection = signal(new Map<number, number>());
  readonly sommeSelection = computed(() => Math.round([...this.selection().values()].reduce((a, b) => a + b, 0) * 100) / 100);

  charger(): void {
    const v = this.f.getRawValue();
    if (!v.compteId) { return; }
    this.selection.set(new Map());
    this.api.get<any>('/api/v1/comptabilite/etats/consultation-compte', { exerciceId: this.ctx.exerciceComptableId(), compteId: v.compteId, tiersId: v.tiersId, lettrage: v.lettrage })
      .subscribe(d => this.data.set(d));
  }

  basculer(l: any): void {
    const m = new Map(this.selection());
    if (m.has(l.ligne_id)) { m.delete(l.ligne_id); } else { m.set(l.ligne_id, Number(l.debit || 0) - Number(l.credit || 0)); }
    this.selection.set(m);
  }

  lettrer(): void {
    this.api.post('/api/v1/comptabilite/lettrage/lettrer', { ligneIds: [...this.selection().keys()] }).subscribe(() => this.charger());
  }

  delettrer(l: any): void {
    this.dialogs.confirmer({ titre: 'Délettrer', message: `Retirer la lettre ${l.code_lettrage} de cette ligne ?`, confirmer: 'Délettrer' })
      .subscribe(() => this.api.post(`/api/v1/comptabilite/lettrage/lignes/${l.ligne_id}/delettrer`).subscribe(() => this.charger()));
  }

  automatique(): void {
    const v = this.f.getRawValue();
    this.api.post<any>('/api/v1/comptabilite/lettrage/automatique', {}, { compteId: v.compteId, tiersId: v.tiersId }).subscribe(() => this.charger());
  }
}
