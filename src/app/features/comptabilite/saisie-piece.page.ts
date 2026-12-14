import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { ContextService } from '../../core/context/context.service';
import { DialogService } from '../../core/services/dialog.service';
import { NotifyService } from '../../core/services/notify.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusChipComponent } from '../../shared/components/status-chip.component';
import { FkSelectComponent } from '../../shared/components/fk-select.component';
import { MontantPipe } from '../../shared/pipes/montant.pipe';
import { DateFrPipe, isoDate } from '../../shared/pipes/date-fr.pipe';

type Ligne = FormGroup<{
  compteComptableId: FormControl<number | null>; tiersId: FormControl<number | null>; libelle: FormControl<string>;
  debit: FormControl<number | null>; credit: FormControl<number | null>; dateEcheance: FormControl<Date | null>;
  projetId: FormControl<number | null>; centreCoutId: FormControl<number | null>; reference: FormControl<string>;
}>;

const R = '/api/v1/comptabilite/saisie';

/** Saisie d'une pièce comptable multi-lignes : contrôle d'équilibre en direct, équilibrage, analytique, cycle de validation. */
@Component({
  selector: 'app-saisie-piece',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ...MATERIAL, PageHeaderComponent, StatusChipComponent, FkSelectComponent, MontantPipe, DateFrPipe],
  templateUrl: './saisie-piece.page.html',
  styleUrl: './saisie-piece.page.scss'
})
export class SaisiePiecePage implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private dialogs = inject(DialogService);
  private notify = inject(NotifyService);
  auth = inject(AuthService);
  ctx = inject(ContextService);

  readonly piece = signal<Record<string, any> | null>(null);
  readonly enCours = signal(false);
  readonly analytique = signal(false);
  readonly totaux = signal({ debit: 0, credit: 0 });
  readonly ecart = computed(() => Math.round((this.totaux().debit - this.totaux().credit) * 100) / 100);
  readonly modifiable = computed(() => {
    const st = this.piece()?.['statut'];
    return !st || st === 'BROUILLON' || st === 'REJETEE';
  });
  readonly comptesFiltres = { accepteEcriture: true, estActif: true };

  entete = new FormGroup({
    journalId: new FormControl<number | null>(null, Validators.required),
    datePiece: new FormControl<Date | null>(new Date(), Validators.required),
    libelle: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(255)] }),
    referenceExterne: new FormControl('', { nonNullable: true }),
    typePiece: new FormControl('', { nonNullable: true }),
    deviseId: new FormControl<number | null>(null),
    dateEcheance: new FormControl<Date | null>(null)
  });
  lignes = new FormArray<Ligne>([]);

  ngOnInit(): void {
    this.lignes.valueChanges.subscribe(() => this.recalculer());
    this.entete.controls.libelle.valueChanges.subscribe(v => {
      this.lignes.controls.forEach(l => { if (!l.controls.libelle.dirty) { l.controls.libelle.setValue(v, { emitEvent: false }); } });
    });
    const id = this.route.snapshot.paramMap.get('id');
    if (id && id !== 'nouvelle') {
      this.charger(Number(id));
    } else {
      const j = this.route.snapshot.queryParamMap.get('journal');
      if (j) { this.entete.controls.journalId.setValue(Number(j)); }
      this.ajouter();
      this.ajouter();
    }
  }

  charger(id: number): void {
    this.api.get<any>(`${R}/${id}`).subscribe(r => this.remplir(r));
  }

  private remplir(r: any): void {
    const p = r.piece;
    this.piece.set(p);
    this.entete.patchValue({
      journalId: p.journal_id, datePiece: p.date_piece ? new Date(String(p.date_piece).slice(0, 10) + 'T00:00:00') : null, libelle: p.libelle ?? '',
      referenceExterne: p.reference_externe ?? '', typePiece: p.type_piece ?? '', deviseId: p.devise_id ?? null,
      dateEcheance: p.date_echeance ? new Date(String(p.date_echeance).slice(0, 10) + 'T00:00:00') : null
    }, { emitEvent: false });
    this.lignes.clear({ emitEvent: false });
    for (const l of r.lignes ?? []) {
      const g = this.nouvelleLigne();
      g.patchValue({
        compteComptableId: l.compte_comptable_id, tiersId: l.tiers_id ?? null, libelle: l.libelle ?? '', debit: Number(l.debit) || null, credit: Number(l.credit) || null,
        dateEcheance: l.date_echeance ? new Date(String(l.date_echeance).slice(0, 10) + 'T00:00:00') : null, projetId: l.projet_id ?? null,
        centreCoutId: l.centre_cout_id ?? null, reference: l.reference ?? ''
      }, { emitEvent: false });
      g.controls.libelle.markAsDirty();
      if (l.projet_id || l.centre_cout_id) { this.analytique.set(true); }
      this.lignes.push(g, { emitEvent: false });
    }
    if (!this.modifiable()) { this.entete.disable({ emitEvent: false }); this.lignes.disable({ emitEvent: false }); }
    else { this.entete.enable({ emitEvent: false }); this.lignes.enable({ emitEvent: false }); }
    this.recalculer();
  }

  private nouvelleLigne(): Ligne {
    const g: Ligne = new FormGroup({
      compteComptableId: new FormControl<number | null>(null, Validators.required),
      tiersId: new FormControl<number | null>(null),
      libelle: new FormControl(this.entete.controls.libelle.value, { nonNullable: true }),
      debit: new FormControl<number | null>(null),
      credit: new FormControl<number | null>(null),
      dateEcheance: new FormControl<Date | null>(null),
      projetId: new FormControl<number | null>(null),
      centreCoutId: new FormControl<number | null>(null),
      reference: new FormControl('', { nonNullable: true })
    });
    g.controls.tiersId.valueChanges.subscribe(t => this.compteDuTiers(g, t));
    return g;
  }

  /** Comme dans Sage : en choisissant un tiers (ex. 4110), son compte collectif (411) se met dans la colonne Compte. */
  private compteDuTiers(g: Ligne, tiersId: number | null): void {
    if (!tiersId || g.controls.compteComptableId.value) { return; }
    this.api.page<{ compteCollectifId: number }>('/api/v1/comptabilite/auxiliaires-comptables', { tiersId, size: 5 }).subscribe({
      next: p => {
        const l = p?.content ?? [];
        if (l.length && !g.controls.compteComptableId.value && g.controls.tiersId.value === tiersId) {
          g.controls.compteComptableId.setValue(l[0].compteCollectifId);
        }
      },
      error: () => { /* simple aide à la saisie : sans effet si indisponible */ }
    });
  }

  ajouter(apres?: number): void {
    const g = this.nouvelleLigne();
    const e = this.ecart();
    if (this.lignes.length > 0 && e !== 0) {
      if (e > 0) { g.controls.credit.setValue(e); } else { g.controls.debit.setValue(-e); }
    }
    if (apres === undefined) { this.lignes.push(g); } else { this.lignes.insert(apres + 1, g); }
  }

  dupliquerLigne(i: number): void {
    const g = this.nouvelleLigne();
    g.patchValue(this.lignes.at(i).getRawValue());
    this.lignes.insert(i + 1, g);
  }

  supprimer(i: number): void {
    this.lignes.removeAt(i);
  }

  saisieMontant(i: number, sens: 'debit' | 'credit'): void {
    const l = this.lignes.at(i);
    const v = l.controls[sens].value;
    if (v !== null && Number(v) !== 0) {
      (sens === 'debit' ? l.controls.credit : l.controls.debit).setValue(null);
    }
  }

  equilibrer(i: number): void {
    const l = this.lignes.at(i);
    const d = Number(l.controls.debit.value) || 0;
    const c = Number(l.controls.credit.value) || 0;
    const ecartSansLigne = this.ecart() - d + c;
    l.controls.debit.setValue(ecartSansLigne < 0 ? -ecartSansLigne : null);
    l.controls.credit.setValue(ecartSansLigne > 0 ? ecartSansLigne : null);
  }

  recalculer(): void {
    let d = 0;
    let c = 0;
    for (const l of this.lignes.getRawValue()) {
      d += Number(l.debit) || 0;
      c += Number(l.credit) || 0;
    }
    this.totaux.set({ debit: Math.round(d * 100) / 100, credit: Math.round(c * 100) / 100 });
  }

  enregistrer(puis?: 'soumettre' | 'comptabiliser'): void {
    // Les lignes entièrement vides (sans compte ni montant, ex. ajoutées par Entrée) sont ignorées.
    for (let i = this.lignes.length - 1; i >= 0; i--) {
      const l = this.lignes.at(i).getRawValue();
      if (!l.compteComptableId && !(Number(l.debit) || 0) && !(Number(l.credit) || 0) && this.lignes.length > 1) {
        this.lignes.removeAt(i);
      }
    }
    if (this.entete.invalid || this.lignes.invalid) {
      this.entete.markAllAsTouched();
      this.lignes.markAllAsTouched();
      this.notify.error('Pièce incomplète : ' + this.champsInvalides().join(', ') + '.');
      return;
    }
    const h = this.entete.getRawValue();
    const corps = {
      id: this.piece()?.['id'] ?? null, journalId: h.journalId, datePiece: isoDate(h.datePiece), libelle: h.libelle, referenceExterne: h.referenceExterne || null,
      typePiece: h.typePiece || null, deviseId: h.deviseId, dateEcheance: isoDate(h.dateEcheance),
      lignes: this.lignes.getRawValue().filter(l => (Number(l.debit) || 0) !== 0 || (Number(l.credit) || 0) !== 0).map(l => ({
        compteComptableId: l.compteComptableId, tiersId: l.tiersId, libelle: l.libelle || h.libelle, debit: Number(l.debit) || 0, credit: Number(l.credit) || 0,
        dateEcheance: isoDate(l.dateEcheance), projetId: l.projetId, centreCoutId: l.centreCoutId, reference: l.reference || null
      }))
    };
    this.enCours.set(true);
    this.api.post<any>(R, corps).subscribe({
      next: r => {
        this.enCours.set(false);
        this.remplir(r);
        const id = r.piece.id;
        this.router.navigate(['/app/comptabilite/saisie', id], { replaceUrl: true });
        if (puis) { this.transition(puis); }
      },
      error: () => this.enCours.set(false)
    });
  }

  /** Liste lisible des champs en erreur (en-tête et lignes). */
  private champsInvalides(): string[] {
    const noms: Record<string, string> = { journalId: 'journal', datePiece: 'date de la pièce', libelle: 'libellé', dateEcheance: 'échéance',
      compteComptableId: 'compte', tiersId: 'tiers', debit: 'débit', credit: 'crédit', referenceExterne: 'n° de pièce justificative' };
    const r: string[] = [];
    Object.entries(this.entete.controls).forEach(([k, c]) => { if (c.invalid) { r.push((noms[k] ?? k) + this.erreur(c.errors)); } });
    this.lignes.controls.forEach((g, i) => Object.entries(g.controls).forEach(([k, c]) => {
      if (c.invalid) { r.push(`ligne ${i + 1} : ${noms[k] ?? k}${this.erreur(c.errors)}`); }
    }));
    return r.length ? r : ['vérifiez les champs en rouge'];
  }

  private erreur(e: Record<string, unknown> | null): string {
    if (!e) { return ''; }
    if (e['required']) { return ' obligatoire'; }
    if (e['matDatepickerParse']) { return ' (date invalide)'; }
    return ' (' + Object.keys(e).join(', ') + ')';
  }

  transition(action: 'soumettre' | 'controler' | 'approuver' | 'comptabiliser'): void {
    const id = this.piece()?.['id'];
    if (!id) { return; }
    const go = () => this.api.post<any>(`${R}/${id}/${action}`).subscribe(r => r?.piece ? this.remplir(r) : this.charger(id));
    if (action === 'comptabiliser') {
      this.dialogs.confirmer({ titre: 'Comptabiliser la pièce', message: 'La pièce recevra son numéro définitif et ne pourra plus être modifiée (correction par extourne uniquement).', confirmer: 'Comptabiliser' })
        .subscribe(go);
    } else {
      go();
    }
  }

  rejeter(): void {
    const id = this.piece()?.['id'];
    this.dialogs.confirmer({ titre: 'Rejeter la pièce', message: 'La pièce retourne à son auteur pour correction.', motif: 'obligatoire', danger: true, confirmer: 'Rejeter' })
      .subscribe(r => this.api.post<any>(`${R}/${id}/rejeter`, { motif: r.motif }).subscribe(() => this.charger(id)));
  }

  extourner(): void {
    const id = this.piece()?.['id'];
    this.dialogs.formulaire<{ dateExtourne: string; motif: string }>({
      titre: 'Extourner la pièce', icone: 'undo', description: 'Une pièce inverse sera générée et comptabilisée.', danger: true, valider: 'Extourner',
      champs: [{ name: 'dateExtourne', label: "Date d'extourne", type: 'date' }, { name: 'motif', label: 'Motif', type: 'text', required: true }]
    }).subscribe(v => this.api.post<any>(`${R}/${id}/extourner`, v).subscribe(() => this.charger(id)));
  }

  dupliquer(): void {
    const id = this.piece()?.['id'];
    this.api.post<any>(`${R}/${id}/dupliquer`).subscribe(r => {
      const nid = r?.piece?.id ?? r?.id;
      if (nid) { this.router.navigate(['/app/comptabilite/saisie', nid]).then(() => this.charger(nid)); }
    });
  }

  supprimerPiece(): void {
    const id = this.piece()?.['id'];
    this.dialogs.confirmer({ titre: 'Supprimer le brouillon', message: 'Ce brouillon sera supprimé.', danger: true, confirmer: 'Supprimer' })
      .subscribe(() => this.api.delete(`${R}/${id}`).subscribe(() => this.router.navigate(['/app/comptabilite/saisie'])));
  }

  nouvelle(): void {
    this.router.navigate(['/app/comptabilite/saisie/nouvelle'], { queryParams: { journal: this.entete.controls.journalId.value } }).then(() => {
      this.piece.set(null);
      this.entete.enable();
      this.entete.patchValue({ libelle: '', referenceExterne: '', typePiece: '', dateEcheance: null });
      this.lignes.clear();
      this.ajouter();
      this.ajouter();
    });
  }

  touche(e: KeyboardEvent, i: number): void {
    if (e.key === 'Enter' && !e.shiftKey && this.modifiable()) {
      e.preventDefault();
      if (i === this.lignes.length - 1) { this.ajouter(); }
    }
  }

  peut(action: string): boolean {
    return this.auth.has('PIECES_COMPTABLES_' + action);
  }
}
