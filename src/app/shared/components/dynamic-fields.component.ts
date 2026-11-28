import { Component, Input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { FkSelectComponent } from './fk-select.component';
import { FieldDef } from './dynamic-form';
import { humaniser } from '../../core/metadata/resource-registry';

/** Rend une liste de champs dynamiques sur une grille responsive. */
@Component({
  selector: 'app-dynamic-fields',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatDatepickerModule, MatSlideToggleModule, FkSelectComponent],
  template: `
    <div class="grid" [formGroup]="group">
      @for (d of defs; track d.name) {
        <div class="cell" [class.full]="d.largeur === 'full' || d.type === 'text' || d.type === 'json'" [class.third]="d.largeur === 'third'">
          @switch (d.type) {
            @case ('fk') {
              <app-fk-select [formControlName]="d.name" [table]="d.fk!" [label]="d.label" [required]="!!d.required" [hint]="d.hint" [filtres]="d.filtres"></app-fk-select>
            }
            @case ('enum') {
              <mat-form-field appearance="outline">
                <mat-label>{{ d.label }}</mat-label>
                <mat-select [formControlName]="d.name" [required]="!!d.required">
                  @if (!d.required) { <mat-option [value]="null">—</mat-option> }
                  @for (o of d.options || []; track $index) { <mat-option [value]="val(o)">{{ lib(o) }}</mat-option> }
                </mat-select>
                @if (d.hint) { <mat-hint>{{ d.hint }}</mat-hint> }
              </mat-form-field>
            }
            @case ('bool') {
              <div class="toggle"><mat-slide-toggle [formControlName]="d.name" color="primary">{{ d.label }}</mat-slide-toggle></div>
            }
            @case ('date') {
              <mat-form-field appearance="outline">
                <mat-label>{{ d.label }}</mat-label>
                <input matInput [matDatepicker]="dp" [formControlName]="d.name" [required]="!!d.required" placeholder="jj/mm/aaaa">
                <mat-datepicker-toggle matIconSuffix [for]="dp"></mat-datepicker-toggle>
                <mat-datepicker #dp></mat-datepicker>
                @if (d.hint) { <mat-hint>{{ d.hint }}</mat-hint> }
              </mat-form-field>
            }
            @case ('datetime') {
              <mat-form-field appearance="outline"><mat-label>{{ d.label }}</mat-label>
                <input matInput type="datetime-local" [formControlName]="d.name" [required]="!!d.required"></mat-form-field>
            }
            @case ('time') {
              <mat-form-field appearance="outline"><mat-label>{{ d.label }}</mat-label>
                <input matInput type="time" [formControlName]="d.name" [required]="!!d.required"></mat-form-field>
            }
            @case ('text') {
              <mat-form-field appearance="outline"><mat-label>{{ d.label }}</mat-label>
                <textarea matInput rows="3" [formControlName]="d.name" [required]="!!d.required"></textarea>
                @if (d.hint) { <mat-hint>{{ d.hint }}</mat-hint> }</mat-form-field>
            }
            @case ('json') {
              <mat-form-field appearance="outline"><mat-label>{{ d.label }} (JSON)</mat-label>
                <textarea matInput rows="4" class="mono" [formControlName]="d.name" [required]="!!d.required"></textarea>
                @if (group.get(d.name)?.hasError('json')) { <mat-error>JSON invalide</mat-error> }</mat-form-field>
            }
            @case ('password') {
              <mat-form-field appearance="outline"><mat-label>{{ d.label }}</mat-label>
                <input matInput type="password" autocomplete="new-password" [formControlName]="d.name">
                @if (d.hint) { <mat-hint>{{ d.hint }}</mat-hint> }</mat-form-field>
            }
            @default {
              <mat-form-field appearance="outline">
                <mat-label>{{ d.label }}</mat-label>
                <input matInput [type]="d.type === 'int' || d.type === 'decimal' ? 'number' : 'text'" [step]="d.type === 'decimal' ? '0.01' : '1'"
                       [formControlName]="d.name" [required]="!!d.required" [attr.maxlength]="d.maxLength || null"
                       [class.num]="d.type === 'int' || d.type === 'decimal'">
                @if (d.hint) { <mat-hint>{{ d.hint }}</mat-hint> }
                @if (group.get(d.name)?.hasError('maxlength')) { <mat-error>{{ d.maxLength }} caractères maximum</mat-error> }
                @if (group.get(d.name)?.hasError('email')) { <mat-error>Adresse e-mail invalide</mat-error> }
                @if (group.get(d.name)?.hasError('required')) { <mat-error>Champ obligatoire</mat-error> }
              </mat-form-field>
            }
          }
        </div>
      }
    </div>`,
  styles: [`
    .grid { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); column-gap:16px; }
    .cell.full { grid-column:1 / -1; } mat-form-field { width:100%; }
    .toggle { min-height:56px; display:flex; align-items:center; padding-bottom:20px; }
    .mono { font-family:ui-monospace, Menlo, monospace; font-size:.85rem; } .num { text-align:right; }
    @media (max-width: 720px) { .grid { grid-template-columns:1fr; } }
  `]
})
export class DynamicFieldsComponent {
  @Input({ required: true }) group!: FormGroup;
  @Input({ required: true }) defs: FieldDef[] = [];

  val(o: string | { value: unknown; label: string }): unknown {
    return typeof o === 'string' ? o : o.value;
  }

  lib(o: string | { value: unknown; label: string }): string {
    return typeof o === 'string' ? humaniser(o) : o.label;
  }
}
