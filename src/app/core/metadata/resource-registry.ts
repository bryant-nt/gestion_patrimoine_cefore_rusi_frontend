import { RAW_MODULES, RAW_RESOURCES } from './resources.generated';
import { FieldMeta, ModuleMeta, RawField, RawResource, ResourceMeta } from './resource.model';

const cache = new Map<string, ResourceMeta>();

/** Champs techniques masqués à l'écran (toujours gérés par le serveur). */
const CHAMPS_MASQUES: Record<string, string[]> = {
  roles: ['estSysteme']
};

/** Champs gérés par le serveur : visibles en liste et en fiche, absents des formulaires. */
const CHAMPS_SYSTEME: Record<string, string[]> = {
  utilisateurs: ['photo', 'derniereConnexion', 'changementMotDePasse', 'tentativesEchec', 'dateVerrouillage', 'mfaActive',
    'dateChangementMotDePasse', 'dateExpirationReinitialisation']
};

function toField(f: RawField, systeme: string[] = []): FieldMeta {
  return {
    name: f.n, label: f.l, type: f.t, required: !!f.r, maxLength: f.m, options: f.e, fk: f.fk, auto: systeme.includes(f.n) ? 'systeme' : f.a,
    sensitive: !!f.s, hint: f.h, createOnly: !!f.c
  };
}

function toResource(r: RawResource): ResourceMeta {
  const masques = CHAMPS_MASQUES[r.t] ?? [];
  const systeme = CHAMPS_SYSTEME[r.t] ?? [];
  return {
    table: r.t, label: r.l, module: r.m, path: r.p, permission: r.r,
    fields: r.f.filter(f => !masques.includes(f.n)).map(f => toField(f, systeme)), columns: r.c.filter(c => !masques.includes(c)),
    codeField: r.cf, labelField: r.lf, readOnly: !!r.ro, hasStatut: !!r.st, statutManaged: !!r.sm,
    children: (r.ch || []).map(c => ({ table: c.t, field: c.f })), exercice: !!r.ex, actions: r.x || []
  };
}

/** Accès aux métadonnées des 256 ressources de l'ERP. */
export const Registry = {
  get(table: string): ResourceMeta | undefined {
    if (!cache.has(table)) {
      const raw = RAW_RESOURCES[table];
      if (!raw) { return undefined; }
      cache.set(table, toResource(raw));
    }
    return cache.get(table);
  },
  all(): ResourceMeta[] {
    return Object.keys(RAW_RESOURCES).map(t => Registry.get(t)!);
  },
  modules(): ModuleMeta[] {
    return RAW_MODULES.map(m => ({ key: m.k, label: m.l, icon: m.i, tables: m.t }));
  },
  module(key: string): ModuleMeta | undefined {
    return Registry.modules().find(m => m.key === key);
  },
  field(table: string, name: string): FieldMeta | undefined {
    return Registry.get(table)?.fields.find(f => f.name === name);
  }
};

/** Libellé lisible d'une valeur d'énumération (EN_COURS → En cours). */
export function humaniser(v: unknown): string {
  if (v === null || v === undefined || v === '') { return ''; }
  const s = String(v).replace(/_/g, ' ').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
