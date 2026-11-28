import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { formatAuto, libelleCle } from '../../shared/components/value';
import { isoDate } from '../../shared/pipes/date-fr.pipe';

interface TypeImport { cle: 'plan-comptable' | 'ecritures' | 'soldes-ouverture'; titre: string; texte: string; icone: string; permission: string; }

/** Reprise de données au format CSV (plan comptable, écritures, soldes d'ouverture — compatible exports Sage). */
@Component({
  selector: 'app-import-comptable',
  standalone: true,
  imports: [FormsModule, ...MATERIAL, PageHeaderComponent],
  template: `
    <app-page-header title="Imports comptables" icon="upload_file" subtitle="Reprise des données d'un ancien logiciel (fichiers CSV séparés par point-virgule)"
                     [crumbs]="[{ label: 'Comptabilité générale', link: '/app/m/comptabilite' }, { label: 'Imports' }]"></app-page-header>
    <div class="grid-3">
      @for (t of types; track t.cle) {
        @if (auth.has(t.permission)) {
          <div class="card imp">
            <div class="ic"><mat-icon>{{ t.icone }}</mat-icon></div>
            <h3>{{ t.titre }}</h3><p>{{ t.texte }}</p>
            <button mat-button color="primary" (click)="modele(t.cle)"><mat-icon>download</mat-icon> Télécharger le modèle</button>
            @if (t.cle === 'soldes-ouverture') {
              <mat-form-field subscriptSizing="dynamic" class="w-full"><mat-label>Date des soldes</mat-label>
                <input matInput [matDatepicker]="dp" [(ngModel)]="dateSoldes"><mat-datepicker-toggle matIconSuffix [for]="dp"></mat-datepicker-toggle><mat-datepicker #dp></mat-datepicker></mat-form-field>
            }
            @if (t.cle === 'ecritures') { <mat-checkbox [(ngModel)]="comptabiliser">Comptabiliser directement les pièces équilibrées</mat-checkbox> }
            <label class="drop"><mat-icon>cloud_upload</mat-icon> Choisir le fichier CSV<input type="file" accept=".csv,.txt" hidden (change)="envoyer(t, $event)"></label>
          </div>
        }
      }
    </div>
    @if (resultat(); as r) {
      <div class="card" style="margin-top:16px">
        <h3 class="card-title">Résultat de l'import</h3>
        <dl class="kv">@for (k of cles(r); track k) {<dt>{{ lib(k) }}</dt><dd>{{ fmt(k, r[k]) }}</dd>}</dl>
        @for (e of r.erreurs || []; track $index) { <div class="err"><mat-icon>error</mat-icon> {{ e }}</div> }
      </div>
    }`,
  styles: [`.imp { display:flex; flex-direction:column; gap:10px; } .imp h3 { margin:0; } .imp p { margin:0; color:var(--text-muted); font-size:.88rem; line-height:1.5; }
    .ic { width:46px; height:46px; border-radius:14px; display:grid; place-items:center; background:var(--accent-soft); color:var(--accent); }
    .drop { display:flex; gap:8px; align-items:center; justify-content:center; padding:16px; border:2px dashed var(--border); border-radius:12px; cursor:pointer; color:var(--accent); font-weight:600; }
    .drop:hover { background:var(--accent-soft); } .kv { display:grid; grid-template-columns:auto 1fr; gap:6px 16px; } dt { color:var(--text-muted); } dd { margin:0; font-weight:600; }
    .err { display:flex; gap:8px; align-items:center; color:#991b1b; background:#fee2e2; border-radius:10px; padding:6px 10px; margin-top:6px; font-size:.85rem; }`]
})
export class ImportComptablePage {
  private api = inject(ApiService);
  auth = inject(AuthService);
  dateSoldes: Date | null = null;
  comptabiliser = false;
  readonly resultat = signal<any>(null);
  lib = libelleCle;
  fmt = formatAuto;
  types: TypeImport[] = [
    { cle: 'plan-comptable', titre: 'Plan comptable', icone: 'account_tree', permission: 'COMPTES_COMPTABLES_CREER', texte: 'Numéro, intitulé, type et nature des comptes. Les comptes existants sont mis à jour.' },
    { cle: 'ecritures', titre: 'Écritures', icone: 'receipt_long', permission: 'PIECES_COMPTABLES_IMPORTER', texte: 'Journal, date, n° de pièce, compte, tiers, libellé, débit, crédit. Une pièce par n° de pièce.' },
    { cle: 'soldes-ouverture', titre: "Soldes d'ouverture", icone: 'start', permission: 'PIECES_COMPTABLES_IMPORTER', texte: 'Compte, tiers, débit, crédit : génère la pièce d’à-nouveaux dans le journal AN.' }
  ];

  modele(type: string): void {
    this.api.download(`/api/v1/comptabilite/import/modeles/${type}`, undefined, `modele-${type}.csv`).subscribe();
  }

  envoyer(t: TypeImport, ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const fichier = input.files?.[0];
    if (!fichier) { return; }
    const fd = new FormData();
    fd.append('fichier', fichier);
    const p: Record<string, any> = {};
    if (t.cle === 'ecritures') { p['comptabiliser'] = this.comptabiliser; }
    if (t.cle === 'soldes-ouverture') { p['date'] = isoDate(this.dateSoldes) ?? isoDate(new Date()); }
    this.api.upload<any>(`/api/v1/comptabilite/import/${t.cle}`, fd, p).subscribe({ next: r => { this.resultat.set(r); input.value = ''; }, error: () => input.value = '' });
  }

  cles(r: Record<string, unknown>): string[] {
    return Object.keys(r).filter(k => typeof r[k] !== 'object' || r[k] === null);
  }
}
