import { RAW_MODULES, RAW_RESOURCES } from './resources.generated';
import { FieldMeta, ModuleMeta, RawField, RawResource, ResourceMeta } from './resource.model';

const cache = new Map<string, ResourceMeta>();

/** Ressources ajoutées après la génération initiale. */
const RESSOURCES_AJOUTEES: Record<string, RawResource> = {
  types_tiers: {
    t: 'types_tiers', l: 'Types de tiers', m: 'referentiel', p: '/api/v1/referentiel/types-tiers', r: 'TYPES_TIERS',
    f: [
      { n: 'code', l: 'Code', t: 'string', r: 1, m: 30, h: 'Majuscules, sans espace (ex. ETABLISSEMENT_SCOLAIRE)' },
      { n: 'libelle', l: 'Libellé', t: 'string', r: 1, m: 100 },
      { n: 'description', l: 'Description', t: 'string', m: 255 },
      { n: 'statut', l: 'Statut', t: 'string', m: 20 }
    ],
    c: ['code', 'libelle', 'description', 'statut'], cf: 'code', lf: 'libelle', st: 1, ch: [], x: []
  } as unknown as RawResource
};
const RESSOURCES: Record<string, RawResource> = { ...RAW_RESOURCES, ...RESSOURCES_AJOUTEES };
/** Position dans le menu des ressources ajoutées : table → table après laquelle l'insérer. */
const PLACE_MENU: Record<string, string> = { types_tiers: 'tiers' };

/** Champs techniques masqués à l'écran (toujours gérés par le serveur). */
const CHAMPS_MASQUES: Record<string, string[]> = {
  roles: ['estSysteme']
};

/** Champs gérés par le serveur : visibles en liste et en fiche, absents des formulaires. */
const CHAMPS_SYSTEME: Record<string, string[]> = {
  utilisateurs: ['photo', 'derniereConnexion', 'changementMotDePasse', 'tentativesEchec', 'dateVerrouillage', 'mfaActive',
    'dateChangementMotDePasse', 'dateExpirationReinitialisation'],
  delegations: ['statut', 'approuvePar'],
  attributions_responsabilites: ['attribuePar'],
  periodes_budgetaires: ['statut'],
  ecritures_recurrentes: ['derniereExecution'],
  tiers_bancaires: ['numeroMasque'],
  comptes_comptables: ['classe'],
  comptes_bancaires: ['numeroMasque'],
  tiers: ['comptesAuxiliaires'],
  tiers_clients: ['compteAuxiliaire'],
  tiers_fournisseurs: ['compteAuxiliaire']
};

/** Listes déroulantes filtrées et aides de saisie sur certaines clés étrangères. */
const FK_FILTRES: Record<string, Record<string, { filtres: Record<string, string | number | boolean>; hint?: string }>> = {
  tiers_clients: { compteCollectifId: { filtres: { estCollectif: true, estActif: true },
    hint: 'Vide = 411 Clients ordinaires. Le n° du client (ex. 4110, 4111…) est créé automatiquement.' } },
  tiers_fournisseurs: { compteCollectifId: { filtres: { estCollectif: true, estActif: true },
    hint: 'Vide = 401 Fournisseurs ordinaires. Le n° du fournisseur (ex. 4010, 4011…) est créé automatiquement.' } }
};

/** Listes de valeurs pour des champs texte libres : évite les fautes de frappe. */
const ACTIF_INACTIF = ['ACTIF', 'INACTIF'];
const TABLES_ACTIF_INACTIF = ['types_tiers', 'devises', 'tiers', 'tiers_bancaires', 'banques', 'comptes_bancaires', 'caisses', 'modes_paiement',
  'categories_taxes', 'taxes', 'unites_mesure', 'categories_articles', 'categories_immobilisations', 'lieux_geographiques',
  'programmes_budgetaires', 'classifications_economiques', 'auxiliaires_comptables', 'regles_comptabilisation',
  'correspondances_comptes_rubriques'];
const LISTES: Record<string, Record<string, { options: string[]; defaut?: string; parametre?: string; table?: string }>> = {
  tiers: {
    nature: { options: ['MORALE', 'PHYSIQUE'], defaut: 'MORALE' },
    typeTiers: { options: ['ENTREPRISE', 'PARTICULIER', 'ORGANISME', 'ADMINISTRATION', 'ONG', 'AUTRE'], table: 'types_tiers' }
  },
  tiers_fournisseurs: { statutFournisseur: { options: ACTIF_INACTIF, defaut: 'ACTIF' } },
  tiers_clients: { statutClient: { options: ACTIF_INACTIF, defaut: 'ACTIF' } },
  tiers_beneficiaires: { statutBeneficiaire: { options: ACTIF_INACTIF, defaut: 'ACTIF' } },
  unites_mesure: { typeUnite: { options: ['QUANTITE', 'POIDS', 'VOLUME', 'LONGUEUR', 'SURFACE', 'TEMPS'], defaut: 'QUANTITE' } },
  categories_immobilisations: { methodeAmortissement: { options: ['LINEAIRE', 'DEGRESSIF'], defaut: 'LINEAIRE' } },
  comptes_comptables: {
    typeCompte: { options: ['CAPITAUX', 'DETTES_FINANCIERES', 'IMMOBILISATION', 'AMORTISSEMENT', 'STOCK', 'TIERS', 'TRESORERIE', 'CHARGE', 'PRODUIT'] },
    natureSolde: { options: ['DEBITEUR', 'CREDITEUR', 'MIXTE'] }
  },
  journaux_comptables: {
    typeJournal: { options: ['ACHAT', 'VENTE', 'BANQUE', 'CAISSE', 'OD', 'PAIE', 'A_NOUVEAU', 'IMMOBILISATION', 'STOCK'] }
  },
  modeles_ecritures_lignes: { sens: { options: ['DEBIT', 'CREDIT'] } },
  ecritures_recurrentes: {
    periodicite: { options: ['MENSUELLE', 'TRIMESTRIELLE', 'SEMESTRIELLE', 'ANNUELLE', 'HEBDOMADAIRE'], defaut: 'MENSUELLE' },
    statut: { options: ['ACTIF', 'INACTIF'], defaut: 'ACTIF' }
  },
  taxes: { baseCalcul: { options: ['HT', 'TTC'], defaut: 'HT' } },
  devises: { modeArrondi: { options: ['HALF_UP', 'HALF_EVEN', 'DOWN'], defaut: 'HALF_UP' } },
  utilisateur_perimetres: { typePerimetre: { options: ['COMPTABILITE', 'BUDGET', 'TRESORERIE', 'CONSULTATION', 'AUDIT', 'INTERIM'] } }
};

function listeDe(table: string, champ: string): { options: string[]; defaut?: string; parametre?: string; table?: string } | undefined {
  if (LISTES[table]?.[champ]) { return LISTES[table][champ]; }
  if (champ === 'statut' && TABLES_ACTIF_INACTIF.includes(table)) { return { options: ACTIF_INACTIF, defaut: 'ACTIF' }; }
  return undefined;
}

/**
 * Fiches regroupées : ces tables ne figurent plus dans le menu, elles se gèrent depuis les onglets de la fiche parente.
 * L'ordre des onglets suit l'ordre de la liste ; les autres enfants (documents d'achat…) viennent ensuite.
 */
const ONGLETS: Record<string, { table: string; field: string; label: string }[]> = {
  tiers: [
    { table: 'tiers_fournisseurs', field: 'tiersId', label: 'Fournisseur' },
    { table: 'tiers_clients', field: 'tiersId', label: 'Client' },
    { table: 'tiers_bailleurs', field: 'tiersId', label: 'Bailleur' },
    { table: 'tiers_beneficiaires', field: 'tiersId', label: 'Bénéficiaire' },
    { table: 'tiers_contacts', field: 'tiersId', label: 'Contacts' },
    { table: 'tiers_bancaires', field: 'tiersId', label: 'Comptes bancaires' }
  ],
  modeles_ecritures: [
    { table: 'modeles_ecritures_lignes', field: 'modeleEcritureId', label: 'Lignes du modèle' }
  ],
  regles_comptabilisation: [
    { table: 'regles_comptabilisation_lignes', field: 'regleComptabilisationId', label: 'Lignes de la règle' }
  ],
  lettrages: [
    { table: 'lettrages_lignes', field: 'lettrageId', label: 'Lignes lettrées' }
  ]
};
/** Tables de paramétrage avancé, non utilisées par le moteur actuel : retirées du menu pour ne pas dérouter les utilisateurs. */
const NON_UTILISEES = ['regles_comptabilisation', 'correspondances_comptes_rubriques'];
/** Listes déjà affichées en entier dans un écran du même module (pas de doublon dans le menu ; elles restent ouvertes depuis l'écran). */
const DANS_UN_ECRAN = ['historique_acces', 'mouvements_tresorerie', 'releves_bancaires', 'rapprochements_bancaires', 'amortissements',
  'plans_amortissement', 'emprunts_echeances', 'alertes', 'documents'];
const MASQUEES_DU_MENU = new Set([...Object.values(ONGLETS).flat().map(o => o.table), ...NON_UTILISEES, ...DANS_UN_ECRAN]);

/** Registres alimentés uniquement par l'ERP (clôtures automatiques ou par les actions) : consultation et export seulement. */
const LECTURE_SEULE = new Set(['clotures_comptables', 'clotures_budgetaires', 'historique_clotures', 'reports_a_nouveau', 'soldes_ouverture', 'pieces_comptables_lignes', 'lettrages', 'lettrages_lignes', 'operations_extourne', 'generations_comptables', 'auxiliaires_comptables',
  // trésorerie : alimentée par la comptabilité générale, consultation et rapports seulement
  'ordres_paiement', 'ordres_paiement_lignes', 'paiements', 'mouvements_tresorerie', 'operations_bancaires', 'releves_bancaires_lignes',
  'rapprochements_bancaires', 'rapprochements_bancaires_lignes', 'mouvements_caisse', 'ouvertures_caisses', 'fermetures_caisses', 'inventaires_caisses']);

/** Champs normalement remplis depuis le contexte, mais à choisir explicitement dans certains écrans. */
const CHAMPS_A_CHOISIR: Record<string, string[]> = {
  utilisateur_perimetres: ['entiteId'],
  tiers_bancaires: ['tiersId', 'numeroCompte'],
  comptes_bancaires: ['numeroCompte'],
  comptes_comptables: ['numeroCompte', 'planComptableId'],
  ecritures_recurrentes: ['modeleEcritureId']
};

function toField(f: RawField, systeme: string[] = [], aChoisir: string[] = []): FieldMeta {
  if (aChoisir.includes(f.n)) { return { ...toField({ ...f, a: undefined }), required: true }; }
  return {
    name: f.n, label: f.l, type: f.t, required: !!f.r, maxLength: f.m, options: f.e, fk: f.fk, auto: systeme.includes(f.n) ? 'systeme' : f.a,
    sensitive: !!f.s, hint: f.h, createOnly: !!f.c
  };
}

function avecListe(table: string, f: FieldMeta): FieldMeta {
  const l = f.type === 'string' && !f.options ? listeDe(table, f.name) : undefined;
  return l ? { ...f, type: 'enum', options: l.options, defaut: l.defaut, parametreListe: l.parametre, listeTable: l.table } : f;
}

function avecFiltre(table: string, f: FieldMeta): FieldMeta {
  const x = FK_FILTRES[table]?.[f.name];
  return x ? { ...f, filtres: x.filtres, hint: x.hint ?? f.hint } : f;
}

function toResource(r: RawResource): ResourceMeta {
  const masques = CHAMPS_MASQUES[r.t] ?? [];
  const systeme = CHAMPS_SYSTEME[r.t] ?? [];
  const aChoisir = CHAMPS_A_CHOISIR[r.t] ?? [];
  return {
    table: r.t, label: r.l, module: r.m, path: r.p, permission: r.r,
    fields: r.f.filter(f => !masques.includes(f.n)).map(f => avecFiltre(r.t, avecListe(r.t, toField(f, systeme, aChoisir)))), columns: r.c.filter(c => !masques.includes(c)),
    codeField: r.cf, labelField: r.lf, readOnly: !!r.ro || LECTURE_SEULE.has(r.t), hasStatut: !!r.st, statutManaged: !!r.sm,
    children: [
      ...(ONGLETS[r.t] ?? []),
      ...(r.ch || []).filter(c => !(ONGLETS[r.t] ?? []).some(o => o.table === c.t)).map(c => ({ table: c.t, field: c.f }))
    ], exercice: !!r.ex, actions: r.x || []
  };
}

/** Accès aux métadonnées des 256 ressources de l'ERP. */
export const Registry = {
  get(table: string): ResourceMeta | undefined {
    if (!cache.has(table)) {
      const raw = RESSOURCES[table];
      if (!raw) { return undefined; }
      cache.set(table, toResource(raw));
    }
    return cache.get(table);
  },
  all(): ResourceMeta[] {
    return Object.keys(RESSOURCES).map(t => Registry.get(t)!);
  },
  modules(): ModuleMeta[] {
    return RAW_MODULES.map(m => {
      const tables = [...m.t];
      for (const [ajout, apres] of Object.entries(PLACE_MENU)) {
        const i = tables.indexOf(apres);
        if (i >= 0 && !tables.includes(ajout)) { tables.splice(i + 1, 0, ajout); }
      }
      return { key: m.k, label: m.l, icon: m.i, tables: tables.filter(t => !MASQUEES_DU_MENU.has(t)) };
    });
  },
  module(key: string): ModuleMeta | undefined {
    return Registry.modules().find(m => m.key === key);
  },
  field(table: string, name: string): FieldMeta | undefined {
    return Registry.get(table)?.fields.find(f => f.name === name);
  }
};

/** Libellé lisible d'une valeur d'énumération (EN_COURS → En cours). */
const ACCENTS: Record<string, string> = {
  COMPTABILISE: 'comptabilisé', VALIDE: 'validé', APPROUVE: 'approuvé', CONTROLE: 'contrôlé', REJETE: 'rejeté', EXTOURNE: 'extourné',
  CLOTURE: 'clôturé', CLOTUREE: 'clôturée', CONTROLEE: 'contrôlée', TERMINE: 'terminé', ANNULE: 'annulé', EXPIRE: 'expiré', PAYE: 'payé',
  BLOQUE: 'bloqué', ARCHIVE: 'archivé', SIGNE: 'signé', CONFIRME: 'confirmé', EXECUTE: 'exécuté', EXECUTEE: 'exécutée', DECLARE: 'déclaré',
  DEPOSEE: 'déposée', RECEPTIONNEE: 'réceptionnée', GENEREE: 'générée', EFFECTUEE: 'effectuée', REALISE: 'réalisé', REALISEE: 'réalisée',
  PREVU: 'prévu', PREVUE: 'prévue', SOLDE: 'soldé', RAPPROCHE: 'rapproché', CREDITEUR: 'créditeur', DEBITEUR: 'débiteur', A: 'à',
  PLANIFIEE: 'planifiée', VERIFIER: 'vérifier', RECUE: 'reçue', ELIGIBLE: 'éligible', INTERIM: 'intérim', DEGRESSIF: 'dégressif',
  LINEAIRE: 'linéaire', TRESORERIE: 'trésorerie', MORALE: 'morale', PHYSIQUE: 'physique', ENTITE: 'entité', DETTES: 'dettes'
};

/** Libellé lisible d'une valeur d'énumération (COMPTABILISEE → Comptabilisée, A_VERIFIER → À vérifier). */
export function humaniser(v: unknown): string {
  if (v === null || v === undefined || v === '') { return ''; }
  const s = String(v).split('_').map(m => {
    const u = m.toUpperCase();
    if (ACCENTS[u]) { return ACCENTS[u]; }
    if (u.endsWith('EE') && ACCENTS[u.slice(0, -1)]) { return ACCENTS[u.slice(0, -1)] + 'e'; }
    return m.toLowerCase();
  }).join(' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}
