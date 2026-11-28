import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { formatAuto, libelleCle } from './value';

/** Affiche le résultat d'une opération (clés / valeurs, listes simples). */
@Component({
  selector: 'app-result-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="dlg-head"><mat-icon>task_alt</mat-icon><h2 mat-dialog-title>{{ data.titre }}</h2></div>
    <mat-dialog-content>
      @if (estListe) {
        <table class="tbl">
          <thead><tr>@for (k of colonnes; track k) {<th>{{ lib(k) }}</th>}</tr></thead>
          <tbody>@for (r of liste; track $index) {<tr>@for (k of colonnes; track k) {<td>{{ fmt(k, r[k]) }}</td>}</tr>}</tbody>
        </table>
      } @else if (paires.length) {
        <dl class="kv">@for (p of paires; track p[0]) {<dt>{{ lib(p[0]) }}</dt><dd>{{ fmt(p[0], p[1]) }}</dd>}</dl>
      } @else {
        <p>{{ texte }}</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end"><button mat-flat-button color="primary" mat-dialog-close>Fermer</button></mat-dialog-actions>`,
  styles: [`.dlg-head { display:flex; align-items:center; gap:10px; padding:20px 24px 0; color:var(--success); } .dlg-head h2 { margin:0; padding:0; } .dlg-head h2::before{display:none}
    .kv { display:grid; grid-template-columns:minmax(140px, auto) 1fr; gap:8px 16px; margin:0; } dt { color:var(--text-muted); } dd { margin:0; font-weight:600; font-variant-numeric:tabular-nums; }
    .tbl { width:100%; border-collapse:collapse; font-size:.85rem; } th, td { padding:6px 8px; border-bottom:1px solid var(--border); text-align:left; } th { color:var(--text-muted); font-weight:600; }`]
})
export class ResultDialogComponent {
  data = inject<{ titre: string; valeur: unknown }>(MAT_DIALOG_DATA);
  estListe = Array.isArray(this.data.valeur) && (this.data.valeur as unknown[]).length > 0 && typeof (this.data.valeur as unknown[])[0] === 'object';
  liste = (this.estListe ? this.data.valeur : []) as Record<string, unknown>[];
  colonnes = this.estListe ? Object.keys(this.liste[0]) : [];
  paires = !this.estListe && this.data.valeur && typeof this.data.valeur === 'object'
    ? Object.entries(this.data.valeur as Record<string, unknown>).filter(([, v]) => typeof v !== 'object' || v === null) : [];
  texte = typeof this.data.valeur === 'object' ? 'Opération effectuée.' : String(this.data.valeur ?? 'Opération effectuée.');
  lib = libelleCle;
  fmt = formatAuto;
}
