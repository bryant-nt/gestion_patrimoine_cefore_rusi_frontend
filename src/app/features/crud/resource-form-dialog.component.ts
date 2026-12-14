import { Component, OnInit, inject, signal } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ApiService } from '../../core/api/api.service';
import { Registry } from '../../core/metadata/resource-registry';
import { ResourceMeta } from '../../core/metadata/resource.model';
import { DynamicFieldsComponent } from '../../shared/components/dynamic-fields.component';
import { FieldDef, buildGroup, fromMeta, serialize } from '../../shared/components/dynamic-form';

export interface ResourceFormData { table: string; id?: number; fixe?: Record<string, unknown>; valeurs?: Record<string, unknown>; }

const AUTO_MASQUES = ['entite', 'exercice', 'user', 'statut', 'systeme'];

/** Valeur par défaut « maintenant » (heure locale) pour les champs date / date-heure. */
function maintenant(type: string): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  const jour = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  return type === 'date' ? jour : `${jour}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Formulaire générique de création / modification d'un enregistrement. */
@Component({
  selector: 'app-resource-form-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule, MatProgressBarModule, DynamicFieldsComponent],
  template: `
    <div class="dlg-head">
      <mat-icon>{{ data.id ? 'edit' : 'add_circle' }}</mat-icon>
      <div><h2 mat-dialog-title>{{ data.id ? 'Modifier' : 'Nouveau' }} — {{ meta.label }}</h2>
        <small>Les champs marqués * sont obligatoires. Les numéros, l’entité, l’exercice et l’auteur sont renseignés automatiquement.</small></div>
    </div>
    @if (chargement()) { <mat-progress-bar mode="indeterminate"></mat-progress-bar> }
    <mat-dialog-content>
      @if (form) { <app-dynamic-fields [group]="form" [defs]="defs"></app-dynamic-fields> }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-flat-button color="primary" (click)="enregistrer()" [disabled]="enCours() || !form"><mat-icon>save</mat-icon> Enregistrer</button>
    </mat-dialog-actions>`,
  styles: [`.dlg-head { display:flex; align-items:flex-start; gap:12px; padding:20px 24px 4px; } .dlg-head mat-icon { color:var(--accent); margin-top:4px; }
    .dlg-head h2 { margin:0; padding:0; } .dlg-head h2::before { display:none; } small { color:var(--text-muted); }`]
})
export class ResourceFormDialogComponent implements OnInit {
  data = inject<ResourceFormData>(MAT_DIALOG_DATA);
  private ref = inject(MatDialogRef<ResourceFormDialogComponent>);
  private api = inject(ApiService);
  meta: ResourceMeta = Registry.get(this.data.table)!;
  defs: FieldDef[] = [];
  form?: FormGroup;
  original: Record<string, any> = {};
  readonly chargement = signal(false);
  readonly enCours = signal(false);

  /** Listes dont les valeurs sont gérées dans Paramètres système (ex. LISTE_TYPES_TIERS). */
  private chargerListesParametrees(): void {
    for (const f of this.meta.fields.filter(x => x.listeTable)) {
      const ref = Registry.get(f.listeTable!);
      if (!ref) { continue; }
      this.api.get<any>(ref.path, { size: 500, sort: 'libelle,asc' }).subscribe({
        next: page => {
          const opts = (page?.content ?? []).filter((x: any) => !x.statut || x.statut === 'ACTIF')
            .map((x: any) => ({ value: x.code, label: x.libelle }));
          if (opts.length) {
            this.defs = this.defs.map(d => d.name === f.name ? { ...d, options: opts } : d);
          }
        },
        error: () => void 0
      });
    }
    for (const f of this.meta.fields.filter(x => x.parametreListe)) {
      this.api.get<any>('/api/v1/referentiel/parametres-systeme', { q: f.parametreListe!, size: 20 }).subscribe({
        next: page => {
          const p = (page?.content ?? []).find((x: any) => x.code === f.parametreListe);
          const valeurs = String(p?.valeur ?? '').split(/[,;\n]/).map((v: string) => v.trim()).filter((v: string) => v);
          if (valeurs.length) {
            this.defs = this.defs.map(d => d.name === f.name ? { ...d, options: valeurs } : d);
          }
        },
        error: () => void 0
      });
    }
  }

  ngOnInit(): void {
    const fixes = Object.keys(this.data.fixe ?? {});
    this.defs = this.meta.fields
      .filter(f => !(f.auto && AUTO_MASQUES.includes(f.auto)) && !fixes.includes(f.name) && !(this.data.id && f.createOnly))
      .map(f => {
        const d = fromMeta(f);
        if (f.auto === 'numero') { d.required = false; d.hint = 'Laisser vide : numéro attribué automatiquement'; }
        if (f.sensitive) { d.hint = 'Donnée chiffrée : saisir une nouvelle valeur pour la remplacer'; }
        return d;
      });
    this.chargerListesParametrees();
    if (this.data.id) {
      this.chargement.set(true);
      this.api.get<Record<string, any>>(`${this.meta.path}/${this.data.id}`).subscribe({
        next: r => { this.original = r; this.form = buildGroup(this.defs, r); this.chargement.set(false); },
        error: () => this.ref.close(false)
      });
    } else {
      const defauts: Record<string, unknown> = {};
      for (const f of this.meta.fields) {
        if (f.auto === 'now') { defauts[f.name] = maintenant(f.type); }
        if (f.defaut !== undefined) { defauts[f.name] = f.defaut; }
      }
      this.form = buildGroup(this.defs, { ...defauts, ...(this.data.valeurs ?? {}) });
    }
  }

  enregistrer(): void {
    if (!this.form) { return; }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const valeurs = serialize(this.defs, this.form.getRawValue());
    const corps: Record<string, unknown> = {};
    for (const f of this.meta.fields) {
      if (this.original[f.name] !== undefined) { corps[f.name] = this.original[f.name]; }
    }
    Object.assign(corps, valeurs, this.data.fixe ?? {});
    this.enCours.set(true);
    const req = this.data.id ? this.api.put(`${this.meta.path}/${this.data.id}`, corps) : this.api.post(this.meta.path, corps);
    req.subscribe({ next: r => this.ref.close(r ?? true), error: () => this.enCours.set(false) });
  }
}
