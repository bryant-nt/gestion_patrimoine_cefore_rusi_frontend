import { AbstractControl, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { FieldMeta, FieldType } from '../../core/metadata/resource.model';
import { isoDate } from '../pipes/date-fr.pipe';
import { Params } from '../../core/api/api.service';

/** Définition d'un champ de formulaire dynamique. */
export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  maxLength?: number;
  options?: (string | { value: unknown; label: string })[];
  fk?: string;
  filtres?: Params;
  hint?: string;
  defaut?: unknown;
  largeur?: 'full' | 'half' | 'third';
  min?: number;
}

export function fromMeta(f: FieldMeta): FieldDef {
  return { name: f.name, label: f.label, type: f.type, required: f.required, maxLength: f.maxLength, options: f.options, fk: f.fk, hint: f.hint, filtres: f.filtres };
}

function jsonValide(c: AbstractControl): ValidationErrors | null {
  if (!c.value) { return null; }
  try { JSON.parse(c.value); return null; } catch { return { json: true }; }
}

export function buildGroup(defs: FieldDef[], valeurs: Record<string, unknown> = {}): FormGroup {
  const g: Record<string, FormControl> = {};
  for (const d of defs) {
    const v: any[] = [];
    if (d.required) { v.push(d.type === 'bool' ? Validators.nullValidator : Validators.required); }
    if (d.maxLength) { v.push(Validators.maxLength(d.maxLength)); }
    if (d.type === 'json') { v.push(jsonValide); }
    if (d.type === 'string' && /email/i.test(d.name)) { v.push(Validators.email); }
    if (d.min !== undefined) { v.push(Validators.min(d.min)); }
    let val = valeurs[d.name] ?? d.defaut ?? (d.type === 'bool' ? false : null);
    if (d.type === 'date' && typeof val === 'string') { val = new Date(val.slice(0, 10) + 'T00:00:00'); }
    if (d.type === 'datetime' && typeof val === 'string') { val = val.slice(0, 16); }
    if (d.type === 'json' && val && typeof val !== 'string') { val = JSON.stringify(val, null, 2); }
    g[d.name] = new FormControl(val, v);
  }
  return new FormGroup(g);
}

/** Convertit les valeurs du formulaire au format attendu par l'API (dates ISO, nombres). */
export function serialize(defs: FieldDef[], raw: Record<string, any>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const d of defs) {
    let v = raw[d.name];
    if (v === '' || v === undefined) { v = null; }
    if (v !== null) {
      switch (d.type) {
        case 'date': v = v instanceof Date ? isoDate(v) : String(v).slice(0, 10); break;
        case 'datetime': v = String(v).length === 16 ? v + ':00' : v; break;
        case 'time': v = String(v).length === 5 ? v + ':00' : v; break;
        case 'int': v = Math.trunc(Number(v)); break;
        case 'decimal': v = Number(String(v).replace(/\s/g, '').replace(',', '.')); break;
        case 'bool': v = !!v; break;
      }
    }
    out[d.name] = v;
  }
  return out;
}
