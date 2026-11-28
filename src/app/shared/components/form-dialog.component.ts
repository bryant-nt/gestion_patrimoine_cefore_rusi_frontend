import { Component, inject } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { DynamicFieldsComponent } from './dynamic-fields.component';
import { FieldDef, buildGroup, serialize } from './dynamic-form';

export interface FormDialogData {
  titre: string;
  description?: string;
  icone?: string;
  champs: FieldDef[];
  valeurs?: Record<string, unknown>;
  valider?: string;
  danger?: boolean;
}

/** Petit formulaire modal générique (paramètres d'une opération). Résultat : valeurs sérialisées ou undefined. */
@Component({
  selector: 'app-form-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule, DynamicFieldsComponent],
  template: `
    <div class="dlg-head"><mat-icon>{{ data.icone || 'edit_note' }}</mat-icon><h2 mat-dialog-title>{{ data.titre }}</h2></div>
    <mat-dialog-content>
      @if (data.description) { <p class="desc">{{ data.description }}</p> }
      <app-dynamic-fields [group]="form" [defs]="data.champs"></app-dynamic-fields>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-flat-button [color]="data.danger ? 'warn' : 'primary'" (click)="valider()">{{ data.valider || 'Valider' }}</button>
    </mat-dialog-actions>`,
  styles: [`.dlg-head { display:flex; align-items:center; gap:10px; padding:20px 24px 0; color:var(--accent); } .dlg-head h2 { padding:0; margin:0; }
    .dlg-head h2::before { display:none; } .desc { color:var(--text-muted); margin-top:0; }`]
})
export class FormDialogComponent {
  data = inject<FormDialogData>(MAT_DIALOG_DATA);
  ref = inject(MatDialogRef<FormDialogComponent>);
  form: FormGroup = buildGroup(this.data.champs, this.data.valeurs ?? {});

  valider(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.ref.close(serialize(this.data.champs, this.form.getRawValue()));
  }
}
