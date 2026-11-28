import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';

export interface ConfirmData {
  titre: string;
  message: string;
  confirmer?: string;
  danger?: boolean;
  motif?: 'aucun' | 'optionnel' | 'obligatoire';
  icone?: string;
}

/** Boîte de confirmation (avec motif éventuel). Résultat : false ou { motif }. */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, FormsModule, MatIconModule],
  template: `
    <div class="dlg-head" [class.danger]="data.danger">
      <mat-icon>{{ data.icone || (data.danger ? 'warning' : 'help') }}</mat-icon>
      <h2 mat-dialog-title>{{ data.titre }}</h2>
    </div>
    <mat-dialog-content>
      <p class="msg">{{ data.message }}</p>
      @if (data.motif && data.motif !== 'aucun') {
        <mat-form-field appearance="outline" class="w-full">
          <mat-label>Motif{{ data.motif === 'obligatoire' ? ' *' : '' }}</mat-label>
          <textarea matInput rows="3" [(ngModel)]="motif" maxlength="500"></textarea>
        </mat-form-field>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="ref.close(false)">Annuler</button>
      <button mat-flat-button [color]="data.danger ? 'warn' : 'primary'" [disabled]="data.motif === 'obligatoire' && !motif.trim()"
              (click)="ref.close({ motif: motif.trim() || null })">{{ data.confirmer || 'Confirmer' }}</button>
    </mat-dialog-actions>`,
  styles: [`.dlg-head { display:flex; align-items:center; gap:10px; padding:20px 24px 0; color:var(--accent); } .dlg-head.danger { color:var(--danger); }
    .dlg-head h2 { padding:0; margin:0; } .dlg-head h2::before { display:none; } .msg { color:var(--text); line-height:1.5; } .w-full { width:100%; }`]
})
export class ConfirmDialogComponent {
  data = inject<ConfirmData>(MAT_DIALOG_DATA);
  ref = inject(MatDialogRef<ConfirmDialogComponent>);
  motif = '';
}
