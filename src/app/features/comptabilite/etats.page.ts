import { Component, effect, inject, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MATERIAL } from '../../shared/material';
import { ApiService, Params } from '../../core/api/api.service';
import { ContextService } from '../../core/context/context.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { FkSelectComponent } from '../../shared/components/fk-select.component';
import { MontantPipe } from '../../shared/pipes/montant.pipe';
import { DateFrPipe, isoDate } from '../../shared/pipes/date-fr.pipe';

type Onglet = 'grand-livre' | 'balance' | 'balance-auxiliaire' | 'balance-agee' | 'journal' | 'centralisateur';

const B = '/api/v1/comptabilite/etats';

/** États comptables : grand livre, balances (générale, auxiliaire, âgée), journaux et centralisateur, avec export PDF / Excel / CSV. */
@Component({
  selector: 'app-etats',
  standalone: true,
  imports: [ReactiveFormsModule, ...MATERIAL, PageHeaderComponent, EmptyStateComponent, FkSelectComponent, MontantPipe, DateFrPipe],
  templateUrl: './etats.page.html',
  styles: [`.filtres { display:flex; gap:12px; flex-wrap:wrap; align-items:center; margin:14px 0; } .filtres mat-form-field, .filtres app-fk-select { width:190px; display:block; }
    .entete-etat { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px; color:var(--text-muted); font-size:.85rem; }
    .entete-etat b { color:var(--text-strong); } .scroll { max-height:calc(100vh - 330px); overflow:auto; }
    .pc { cursor:pointer; color:var(--accent); font-weight:600; } .lettre { font-family:ui-monospace, monospace; color:var(--success); font-weight:700; }`]
})
export class EtatsPage {
  private api = inject(ApiService);
  ctx = inject(ContextService);
  readonly onglet = signal<Onglet>('balance');
  readonly data = signal<any>(null);
  readonly chargement = signal(false);
  index = 1;
  readonly onglets: { cle: Onglet; libelle: string; export: boolean }[] = [
    { cle: 'grand-livre', libelle: 'Grand livre', export: true },
    { cle: 'balance', libelle: 'Balance générale', export: true },
    { cle: 'balance-auxiliaire', libelle: 'Balance auxiliaire', export: true },
    { cle: 'balance-agee', libelle: 'Balance âgée', export: false },
    { cle: 'journal', libelle: 'Journaux', export: true },
    { cle: 'centralisateur', libelle: 'Centralisateur', export: false }
  ];

  f = new FormGroup({
    dateDebut: new FormControl<Date | null>(null), dateFin: new FormControl<Date | null>(null),
    compteDebut: new FormControl(''), compteFin: new FormControl(''), tiersId: new FormControl<number | null>(null),
    journalId: new FormControl<number | null>(null), niveau: new FormControl<number | null>(null), classe: new FormControl(''),
    racine: new FormControl('41'), dateReference: new FormControl<Date | null>(null)
  });

  constructor() {
    effect(() => {
      this.ctx.version();
      this.ctx.exerciceComptableId();
      untracked(() => this.charger());
    });
  }

  changerOnglet(i: number): void {
    this.index = i;
    this.onglet.set(this.onglets[i].cle);
    if (this.onglet() === 'balance-auxiliaire' && !this.f.value.racine) { this.f.patchValue({ racine: '4' }); }
    this.charger();
  }

  params(): Params {
    const v = this.f.getRawValue();
    const p: Params = { exerciceId: this.ctx.exerciceComptableId(), dateDebut: isoDate(v.dateDebut), dateFin: isoDate(v.dateFin) };
    switch (this.onglet()) {
      case 'grand-livre': Object.assign(p, { compteDebut: v.compteDebut, compteFin: v.compteFin, tiersId: v.tiersId, journalId: v.journalId }); break;
      case 'balance': Object.assign(p, { niveau: v.niveau, classe: v.classe }); break;
      case 'balance-auxiliaire': Object.assign(p, { racine: v.racine }); break;
      case 'balance-agee': return { exerciceId: this.ctx.exerciceComptableId(), dateReference: isoDate(v.dateReference), racine: v.racine };
      case 'journal': Object.assign(p, { journalId: v.journalId }); break;
      case 'centralisateur': return { exerciceId: this.ctx.exerciceComptableId() };
    }
    return p;
  }

  charger(): void {
    if (!this.ctx.exerciceComptableId()) { return; }
    this.chargement.set(true);
    this.data.set(null);
    this.api.get<any>(`${B}/${this.onglet()}`, this.params()).subscribe({
      next: d => { this.data.set(d); this.chargement.set(false); }, error: () => this.chargement.set(false)
    });
  }

  exporter(format: 'pdf' | 'xlsx' | 'csv'): void {
    this.api.download(`${B}/${this.onglet()}/export`, { ...this.params(), format }, `${this.onglet()}.${format}`, format === 'pdf').subscribe();
  }

  get exportable(): boolean {
    return this.onglets.find(o => o.cle === this.onglet())?.export ?? false;
  }

  ouvrirPiece(id: number): void {
    window.open(`/app/comptabilite/saisie/${id}`, '_blank');
  }
}
