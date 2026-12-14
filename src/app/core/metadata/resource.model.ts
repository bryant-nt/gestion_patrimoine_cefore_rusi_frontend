export type FieldType = 'string' | 'text' | 'json' | 'int' | 'decimal' | 'bool' | 'date' | 'datetime' | 'time' | 'enum' | 'fk' | 'password';

/** Champ tel que généré (clés courtes pour limiter la taille du bundle). */
export interface RawField {
  n: string; l: string; t: FieldType;
  r?: number; m?: number; e?: string[]; fk?: string; a?: string; s?: number; h?: string; c?: number;
}

export interface RawResource {
  t: string; l: string; m: string; p: string; r: string; f: RawField[]; c: string[];
  cf?: string; lf?: string; ro?: number; st?: number; sm?: number; ch?: { t: string; f: string }[]; ex?: number; x: string[];
}

export interface RawModule { k: string; l: string; i: string; t: string[]; }

/** Champ exploitable par les écrans. */
export interface FieldMeta {
  name: string;
  label: string;
  type: FieldType;
  required: boolean;
  maxLength?: number;
  options?: string[];
  fk?: string;
  /** Rempli par le serveur (entite, exercice, user, now, numero, statut) : non saisissable. */
  auto?: string;
  sensitive: boolean;
  hint?: string;
  createOnly: boolean;
  /** Valeur proposée à la création. */
  defaut?: string;
  /** Code du paramètre système qui contient les valeurs de la liste (séparées par des virgules). */
  parametreListe?: string;
  /** Table de référence (code + libellé) qui fournit les valeurs de la liste (ex. types_tiers). */
  listeTable?: string;
  /** Filtres appliqués à la liste déroulante d'une clé étrangère (ex. comptes collectifs seulement). */
  filtres?: Record<string, string | number | boolean>;
}

export interface ResourceMeta {
  table: string;
  label: string;
  module: string;
  path: string;
  permission: string;
  fields: FieldMeta[];
  columns: string[];
  codeField?: string;
  labelField?: string;
  readOnly: boolean;
  hasStatut: boolean;
  statutManaged: boolean;
  children: { table: string; field: string; label?: string }[];
  exercice: boolean;
  actions: string[];
}

export interface ModuleMeta { key: string; label: string; icon: string; tables: string[]; }

export interface Page<T> { content: T[]; page: number; size: number; totalElements: number; totalPages: number; }
export interface OptionItem { id: number; code?: string; libelle?: string; }
