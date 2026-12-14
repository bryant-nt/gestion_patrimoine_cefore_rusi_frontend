/** Écran métier proposé dans le menu et sur la page d'un module. */
export interface Ecran {
  libelle: string;
  lien: string;
  icone: string;
  description?: string;
  permissions?: string[];
  /** Paramètres d'URL (ex. canevas du module seulement). */
  params?: Record<string, string>;
}

export const ECRANS_MODULES: Record<string, Ecran[]> = {
  organisation: [
    { libelle: 'Sessions et connexions', lien: '/app/administration/securite', icone: 'security', description: 'Sessions actives, connexions, comptes', permissions: ['SESSIONS_UTILISATEURS_CONSULTER', 'UTILISATEURS_CONSULTER'] },
    { libelle: 'Canevas CEFORE (rapports Excel)', lien: '/app/rapports/canevas', params: { prefixes: 'ADM' }, icone: 'description', description: 'Rapports Excel du module au format CEFORE-RUSI (ADM)', permissions: ['UTILISATEURS_CONSULTER'] }
  ],
  comptabilite: [
    { libelle: 'Saisie des écritures', lien: '/app/comptabilite/saisie', icone: 'edit_note', description: 'Saisie par journal, validation, comptabilisation', permissions: ['PIECES_COMPTABLES_CONSULTER'] },
    { libelle: 'États comptables', lien: '/app/comptabilite/etats', icone: 'menu_book', description: 'Grand livre, balances, journaux, centralisateur', permissions: ['COMPTABILITE_ETATS_CONSULTER'] },
    { libelle: 'États financiers', lien: '/app/comptabilite/etats-financiers', icone: 'request_page', description: 'Bilan et compte de résultat', permissions: ['COMPTABILITE_ETATS_CONSULTER'] },
    { libelle: 'Lettrage', lien: '/app/comptabilite/lettrage', icone: 'link', description: 'Rapprochement des factures et règlements', permissions: ['LETTRAGES_CONSULTER', 'LETTRAGES_LETTRER'] },
    { libelle: 'Clôtures', lien: '/app/comptabilite/cloture', icone: 'lock_clock', description: 'Périodes, exercices, à-nouveaux', permissions: ['EXERCICES_COMPTABLES_CONSULTER'] },
    { libelle: 'Imports', lien: '/app/comptabilite/import', icone: 'upload_file', description: 'Plan comptable, écritures, soldes d’ouverture', permissions: ['PIECES_COMPTABLES_IMPORTER', 'COMPTES_COMPTABLES_CREER'] },
    { libelle: 'Canevas CEFORE (rapports Excel)', lien: '/app/rapports/canevas', params: { prefixes: 'CPT' }, icone: 'description', description: 'Rapports Excel du module au format CEFORE-RUSI (CPT)', permissions: ['COMPTABILITE_ETATS_CONSULTER'] }
  ],
  budget: [
    { libelle: 'Exécution budgétaire', lien: '/app/budget/execution', icone: 'monitoring', description: 'Dotations, engagements, liquidations, paiements', permissions: ['BUDGET_EXECUTION_CONSULTER'] },
    { libelle: 'Canevas CEFORE (rapports Excel)', lien: '/app/rapports/canevas', params: { prefixes: 'BUD,REP' }, icone: 'description', description: 'Rapports Excel du module au format CEFORE-RUSI (BUD, REP)', permissions: ['LIGNES_BUDGETAIRES_CONSULTER'] }
  ],
  tresorerie: [
    { libelle: 'Position de trésorerie', lien: '/app/tresorerie/position', icone: 'account_balance_wallet', description: 'Banques, caisses, opérations diverses', permissions: ['MOUVEMENTS_TRESORERIE_CONSULTER'] },
    { libelle: 'Rapprochement bancaire', lien: '/app/tresorerie/rapprochement', icone: 'compare_arrows', description: 'Import des relevés et rapprochement', permissions: ['RAPPROCHEMENTS_BANCAIRES_CONSULTER'] },
    { libelle: 'Canevas CEFORE (rapports Excel)', lien: '/app/rapports/canevas', params: { prefixes: 'TRE' }, icone: 'description', description: 'Rapports Excel du module au format CEFORE-RUSI (TRE)', permissions: ['MOUVEMENTS_TRESORERIE_CONSULTER'] }
  ],
  stocks: [
    { libelle: 'État des stocks', lien: '/app/stocks/etat', icone: 'inventory', description: 'Quantités et valorisation par entrepôt', permissions: ['ARTICLES_CONSULTER'] },
    { libelle: 'Canevas CEFORE (rapports Excel)', lien: '/app/rapports/canevas', params: { prefixes: 'STO,PRO' }, icone: 'description', description: 'Rapports Excel du module au format CEFORE-RUSI (STO, PRO)', permissions: ['ARTICLES_CONSULTER'] }
  ],
  patrimoine: [
    { libelle: 'Amortissements', lien: '/app/patrimoine/amortissements', icone: 'trending_down', description: 'Dotations et comptabilisation', permissions: ['AMORTISSEMENTS_CONSULTER'] },
    { libelle: 'Canevas CEFORE (rapports Excel)', lien: '/app/rapports/canevas', params: { prefixes: 'PAT,INV' }, icone: 'description', description: 'Rapports Excel du module au format CEFORE-RUSI (PAT, INV)', permissions: ['IMMOBILISATIONS_CONSULTER'] }
  ],
  rh: [
    { libelle: 'Tableau de bord RH', lien: '/app/rh/effectifs', icone: 'groups', description: 'Effectifs, contrats, congés', permissions: ['EMPLOYES_CONSULTER'] },
    { libelle: 'Canevas CEFORE (rapports Excel)', lien: '/app/rapports/canevas', params: { prefixes: 'PRS,EVA' }, icone: 'description', description: 'Rapports Excel du module au format CEFORE-RUSI (PRS, EVA)', permissions: ['PRESENCES_CONSULTER'] }
  ],
  paie: [
    { libelle: 'Canevas CEFORE (rapports Excel)', lien: '/app/rapports/canevas', params: { prefixes: 'PAI' }, icone: 'description', description: 'Rapports Excel du module au format CEFORE-RUSI (PAI)', permissions: ['BULLETINS_PAIE_CONSULTER'] }
  ],
  declaration: [
    { libelle: 'Déclarations', lien: '/app/declarations', icone: 'gavel', description: 'Calendrier et génération INSS / OBR', permissions: ['DECLARATIONS_FISCALES_CONSULTER', 'DECLARATIONS_SOCIALES_CONSULTER'] }
  ],
  projets: [
    { libelle: 'Portefeuille de projets', lien: '/app/projets/suivi', icone: 'rocket_launch', description: 'Exécution physique et financière', permissions: ['PROJETS_CONSULTER'] },
    { libelle: 'Canevas CEFORE (rapports Excel)', lien: '/app/rapports/canevas', params: { prefixes: 'SUI,PRC' }, icone: 'description', description: 'Rapports Excel du module au format CEFORE-RUSI (SUI, PRC)', permissions: ['ACTIVITES_PROJET_CONSULTER'] }
  ],
  previsions: [
    { libelle: "Simulateur d'emprunt", lien: '/app/previsions/echeancier', icone: 'calculate', description: 'Échéancier et génération', permissions: ['EMPRUNTS_ECHEANCES_CONSULTER'] }
  ],
  ged: [
    { libelle: 'Documents', lien: '/app/ged', icone: 'folder_open', description: 'Dépôt, versions, téléchargement', permissions: ['DOCUMENTS_CONSULTER'] }
  ],
  workflow: [
    { libelle: 'Mes tâches', lien: '/app/workflow/taches', icone: 'task', description: 'Validations en attente' }
  ],
  notification: [
    { libelle: 'Mes notifications', lien: '/app/notifications', icone: 'notifications', description: 'Alertes et messages' }
  ],
  analytique: [
    { libelle: 'Canevas CEFORE (rapports Excel)', lien: '/app/rapports/canevas', params: { prefixes: 'ANA' }, icone: 'description', description: 'Rapports Excel du module au format CEFORE-RUSI (ANA)', permissions: ['CENTRES_COUTS_CONSULTER'] }
  ],
  achats: [
    { libelle: 'Canevas CEFORE (rapports Excel)', lien: '/app/rapports/canevas', params: { prefixes: 'ACH' }, icone: 'description', description: 'Rapports Excel du module au format CEFORE-RUSI (ACH)', permissions: ['FACTURES_FOURNISSEURS_CONSULTER'] }
  ],
  ventes: [
    { libelle: 'Canevas CEFORE (rapports Excel)', lien: '/app/rapports/canevas', params: { prefixes: 'VEN,CAN' }, icone: 'description', description: 'Rapports Excel du module au format CEFORE-RUSI (VEN, CAN)', permissions: ['FACTURES_CLIENTS_CONSULTER'] }
  ]
};
