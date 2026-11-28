import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { estNumerique, formatAuto, libelleCle } from './value';
import { StatusChipComponent } from './status-chip.component';

export interface ColonneAuto { cle: string; titre?: string; total?: boolean; }

/** Tableau de lecture pour des résultats métier bruts (colonnes déduites ou imposées, totaux optionnels). */
@Component({
  selector: 'app-auto-table',
  standalone: true,
  imports: [MatIconModule, StatusChipComponent],
  template: `
    <div class="table-scroll" [style.max-height]="hauteur">
      <table class="etat">
        <thead><tr>@for (c of cols; track c.cle) {<th [class.num]="num(c.cle)">{{ c.titre || lib(c.cle) }}</th>}</tr></thead>
        <tbody>
          @for (r of rows; track $index) {
            <tr [class.clic]="cliquable" (click)="ligne.emit(r)">
              @for (c of cols; track c.cle) {
                <td [class.num]="num(c.cle)">@if (c.cle === 'statut' || c.cle.startsWith('statut_')) {<app-status [value]="r[c.cle]"></app-status>} @else {{{ fmt(c.cle, r[c.cle]) }}}</td>
              }
            </tr>
          }
          @if (totaux && rows.length) {
            <tr class="total">@for (c of cols; track c.cle; let i = $index) {<td [class.num]="num(c.cle)">{{ i === 0 ? 'TOTAL' : (c.total ? fmt(c.cle, somme(c.cle)) : '') }}</td>}</tr>
          }
        </tbody>
      </table>
      @if (!rows.length) { <div class="vide"><mat-icon>inbox</mat-icon> {{ vide }}</div> }
    </div>`,
  styles: [`.vide { display:flex; gap:8px; align-items:center; justify-content:center; padding:24px; color:var(--text-muted); } tr.clic { cursor:pointer; }`]
})
export class AutoTableComponent {
  @Input() rows: Record<string, any>[] = [];
  @Input() colonnes?: (string | ColonneAuto)[];
  @Input() masquer: string[] = [];
  @Input() totaux = false;
  @Input() hauteur = 'none';
  @Input() vide = 'Aucune donnée';
  @Input() cliquable = false;
  @Output() ligne = new EventEmitter<Record<string, any>>();
  lib = libelleCle;
  fmt = formatAuto;

  get cols(): ColonneAuto[] {
    if (this.colonnes?.length) {
      return this.colonnes.map(c => typeof c === 'string' ? { cle: c, total: this.totaux && this.estMontant(c) } : c);
    }
    const r = this.rows?.[0];
    if (!r) { return []; }
    return Object.keys(r).filter(k => !this.masquer.includes(k) && !/(^id$|_id$|Id$|^created|^updated|^deleted|^version$)/.test(k) && (typeof r[k] !== 'object' || r[k] === null))
      .map(k => ({ cle: k, total: this.totaux && this.estMontant(k) }));
  }

  num(cle: string): boolean {
    const r = this.rows?.find(x => x[cle] !== null && x[cle] !== undefined);
    return !!r && estNumerique(cle, r[cle]);
  }

  estMontant(cle: string): boolean {
    return /montant|solde|total|brut|net|valeur|debit|credit|cout|dotation|engage|paye|liquide|depenses|recu|budget|capital|interet|frais|cotisation|retenue|base/i.test(cle);
  }

  somme(cle: string): number {
    return this.rows.reduce((a, r) => a + (Number(r[cle]) || 0), 0);
  }
}
