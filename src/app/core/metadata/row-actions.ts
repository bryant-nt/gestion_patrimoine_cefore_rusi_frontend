import { FieldDef } from '../../shared/components/dynamic-form';

/** Action métier disponible sur une ligne d'une ressource (bouton du menu « Actions »). */
export interface RowAction {
  cle: string;
  libelle: string;
  icone: string;
  permission: string;
  /** URL relative ; {id} est remplacé par l'identifiant de la ligne. */
  url: string;
  methode?: 'POST' | 'GET';
  /** Corps JSON : motif (MotifRequest) ou champs de formulaire. */
  corps?: 'motif' | 'motifOptionnel' | FieldDef[];
  /** Paramètres de requête saisis dans un formulaire. */
  requete?: FieldDef[];
  confirmation?: string;
  danger?: boolean;
  /** Statuts pour lesquels l'action est proposée (vide = toujours). */
  statuts?: string[];
  telechargement?: boolean;
  /** Navigation vers un écran dédié au lieu d'un appel d'API. */
  route?: string;
}

const date = (name: string, label: string, required = false): FieldDef => ({ name, label, type: 'date', required });
const fk = (name: string, label: string, table: string, required = false, filtres?: Record<string, string>): FieldDef => ({ name, label, type: 'fk', fk: table, required, filtres });
const montant = (name: string, label: string, required = false): FieldDef => ({ name, label, type: 'decimal', required });
const texte = (name: string, label: string, required = false): FieldDef => ({ name, label, type: 'string', required, maxLength: 255 });
const TRESOR: FieldDef[] = [fk('compteBancaireId', 'Compte bancaire', 'comptes_bancaires'), fk('caisseId', 'ou caisse', 'caisses')];

const C = '/api/v1/comptabilite/saisie';
const B = '/api/v1/budget/operations';
const T = '/api/v1/tresorerie/operations';
const A = '/api/v1/achats/operations';

export const ROW_ACTIONS: Record<string, RowAction[]> = {
  pieces_comptables: [
    { cle: 'saisie', libelle: 'Ouvrir dans la saisie', icone: 'edit_note', permission: 'PIECES_COMPTABLES_CONSULTER', url: '', route: '/app/comptabilite/saisie/{id}' },
    { cle: 'soumettre', libelle: 'Soumettre', icone: 'send', permission: 'PIECES_COMPTABLES_SOUMETTRE', url: `${C}/{id}/soumettre`, statuts: ['BROUILLON', 'REJETEE'] },
    { cle: 'controler', libelle: 'Contrôler', icone: 'fact_check', permission: 'PIECES_COMPTABLES_CONTROLER', url: `${C}/{id}/controler`, statuts: ['SOUMISE'] },
    { cle: 'approuver', libelle: 'Approuver', icone: 'thumb_up', permission: 'PIECES_COMPTABLES_APPROUVER', url: `${C}/{id}/approuver`, statuts: ['SOUMISE', 'CONTROLEE'] },
    { cle: 'comptabiliser', libelle: 'Comptabiliser (valider définitivement)', icone: 'verified', permission: 'PIECES_COMPTABLES_COMPTABILISER', url: `${C}/{id}/comptabiliser`, statuts: ['BROUILLON', 'SOUMISE', 'CONTROLEE', 'APPROUVEE'], confirmation: 'Une pièce comptabilisée devient définitive (numéro chronologique, non modifiable). Continuer ?' },
    { cle: 'rejeter', libelle: 'Rejeter', icone: 'block', permission: 'PIECES_COMPTABLES_REJETER', url: `${C}/{id}/rejeter`, corps: 'motif', danger: true, statuts: ['SOUMISE', 'CONTROLEE', 'APPROUVEE'] },
    { cle: 'extourner', libelle: 'Extourner', icone: 'undo', permission: 'PIECES_COMPTABLES_EXTOURNER', url: `${C}/{id}/extourner`, corps: [date('dateExtourne', "Date d'extourne"), { name: 'motif', label: 'Motif', type: 'text', required: true }], statuts: ['COMPTABILISEE'], danger: true },
    { cle: 'dupliquer', libelle: 'Dupliquer', icone: 'content_copy', permission: 'PIECES_COMPTABLES_CREER', url: `${C}/{id}/dupliquer` }
  ],
  budgets: [
    { cle: 'soumettre', libelle: 'Soumettre', icone: 'send', permission: 'BUDGETS_SOUMETTRE', url: `${B}/budgets/{id}/soumettre`, statuts: ['BROUILLON', 'REJETE'] },
    { cle: 'approuver', libelle: 'Approuver', icone: 'verified', permission: 'BUDGETS_APPROUVER', url: `${B}/budgets/{id}/approuver`, statuts: ['SOUMIS'] },
    { cle: 'rejeter', libelle: 'Rejeter', icone: 'block', permission: 'BUDGETS_REJETER', url: `${B}/budgets/{id}/rejeter`, corps: 'motif', danger: true, statuts: ['SOUMIS'] },
    { cle: 'situation', libelle: "Situation d'exécution", icone: 'monitoring', permission: 'BUDGET_EXECUTION_CONSULTER', url: '', route: '/app/budget/execution?budgetId={id}' }
  ],
  lignes_budgetaires: [
    { cle: 'disponible', libelle: 'Crédit disponible', icone: 'account_balance_wallet', permission: 'LIGNES_BUDGETAIRES_CONSULTER', url: `${B}/lignes/{id}/disponible`, methode: 'GET' }
  ],
  engagements_budgetaires: [
    { cle: 'valider', libelle: 'Valider (contrôle du disponible)', icone: 'verified', permission: 'ENGAGEMENTS_BUDGETAIRES_VALIDER', url: `${B}/engagements/{id}/valider`, statuts: ['BROUILLON', 'SOUMIS'] },
    { cle: 'annuler', libelle: 'Annuler', icone: 'cancel', permission: 'ENGAGEMENTS_BUDGETAIRES_ANNULER', url: `${B}/engagements/{id}/annuler`, corps: 'motif', danger: true }
  ],
  liquidations_budgetaires: [
    { cle: 'valider', libelle: 'Valider (génère la pièce comptable)', icone: 'verified', permission: 'LIQUIDATIONS_BUDGETAIRES_VALIDER', url: `${B}/liquidations/{id}/valider`, statuts: ['BROUILLON', 'SOUMISE'] },
    { cle: 'annuler', libelle: 'Annuler', icone: 'cancel', permission: 'LIQUIDATIONS_BUDGETAIRES_ANNULER', url: `${B}/liquidations/{id}/annuler`, corps: 'motif', danger: true }
  ],
  ordonnancements_budgetaires: [
    { cle: 'valider', libelle: "Valider (crée l'ordre de paiement)", icone: 'verified', permission: 'ORDONNANCEMENTS_BUDGETAIRES_VALIDER', url: `${B}/ordonnancements/{id}/valider`, statuts: ['BROUILLON', 'SOUMIS'] },
    { cle: 'annuler', libelle: 'Annuler', icone: 'cancel', permission: 'ORDONNANCEMENTS_BUDGETAIRES_ANNULER', url: `${B}/ordonnancements/{id}/annuler`, corps: 'motif', danger: true }
  ],
  reallocations_budgetaires: [
    { cle: 'approuver', libelle: 'Approuver la réallocation', icone: 'swap_horiz', permission: 'REALLOCATIONS_BUDGETAIRES_APPROUVER', url: `${B}/reallocations/{id}/approuver` }
  ],
  revisions_budgetaires: [
    { cle: 'approuver', libelle: 'Approuver la révision', icone: 'published_with_changes', permission: 'REVISIONS_BUDGETAIRES_APPROUVER', url: `${B}/revisions/{id}/approuver` }
  ],
  ordres_paiement: [
    { cle: 'autoriser', libelle: 'Autoriser', icone: 'how_to_reg', permission: 'ORDRES_PAIEMENT_AUTORISER', url: `${T}/ordres/{id}/autoriser`, statuts: ['BROUILLON', 'PREPARE', 'SOUMIS'] },
    { cle: 'executer', libelle: 'Exécuter le paiement', icone: 'payments', permission: 'PAIEMENTS_EXECUTER', url: `${T}/ordres/{id}/executer`, statuts: ['AUTORISE'],
      corps: [date('datePaiement', 'Date de paiement'), ...TRESOR, fk('modePaiementId', 'Mode de paiement', 'modes_paiement'), texte('referenceTransaction', 'Référence de transaction'), { name: 'observations', label: 'Observations', type: 'text' }] },
    { cle: 'rejeter', libelle: 'Rejeter', icone: 'block', permission: 'ORDRES_PAIEMENT_REJETER', url: `${T}/ordres/{id}/rejeter`, corps: 'motif', danger: true, statuts: ['BROUILLON', 'PREPARE', 'SOUMIS', 'AUTORISE'] }
  ],
  paiements: [
    { cle: 'confirmer', libelle: 'Confirmer (relevé bancaire)', icone: 'task_alt', permission: 'PAIEMENTS_CONFIRMER', url: `${T}/paiements/{id}/confirmer`, statuts: ['EXECUTE'], requete: [texte('referenceBancaire', 'Référence bancaire')] },
    { cle: 'annuler', libelle: 'Annuler (contre-passation)', icone: 'undo', permission: 'PAIEMENTS_ANNULER', url: `${T}/paiements/{id}/annuler`, corps: 'motif', danger: true, statuts: ['EXECUTE', 'CONFIRME'] }
  ],
  // caisses : plus d'ouverture / arrêté en trésorerie — les mouvements viennent de la comptabilité générale
  releves_bancaires: [
    { cle: 'rapprocher', libelle: 'Rapprochement automatique', icone: 'join_inner', permission: 'RAPPROCHEMENTS_BANCAIRES_RAPPROCHER', url: `${T}/releves/{id}/rapprocher` }
  ],
  rapprochements_bancaires: [
    { cle: 'etat', libelle: 'État de rapprochement', icone: 'compare_arrows', permission: 'RAPPROCHEMENTS_BANCAIRES_CONSULTER', url: '', route: '/app/tresorerie/rapprochement/{id}' },
    { cle: 'valider', libelle: 'Valider le rapprochement', icone: 'verified', permission: 'RAPPROCHEMENTS_BANCAIRES_VALIDER', url: `${T}/rapprochements/{id}/valider` }
  ],
  demandes_achat: [
    { cle: 'soumettre', libelle: 'Soumettre', icone: 'send', permission: 'DEMANDES_ACHAT_SOUMETTRE', url: `${A}/demandes/{id}/soumettre`, statuts: ['BROUILLON', 'REJETEE'] },
    { cle: 'approuver', libelle: 'Approuver', icone: 'thumb_up', permission: 'DEMANDES_ACHAT_APPROUVER', url: `${A}/demandes/{id}/approuver`, statuts: ['SOUMISE'] },
    { cle: 'rejeter', libelle: 'Rejeter', icone: 'block', permission: 'DEMANDES_ACHAT_REJETER', url: `${A}/demandes/{id}/rejeter`, corps: 'motif', danger: true, statuts: ['SOUMISE'] },
    { cle: 'commander', libelle: 'Transformer en bon de commande', icone: 'shopping_cart_checkout', permission: 'COMMANDES_ACHAT_CREER', url: `${A}/demandes/{id}/commander`, statuts: ['APPROUVEE'],
      requete: [fk('fournisseurId', 'Fournisseur', 'tiers', true), date('dateLivraison', 'Livraison prévue')] }
  ],
  commandes_achat: [
    { cle: 'valider', libelle: 'Valider (engagement budgétaire)', icone: 'verified', permission: 'COMMANDES_ACHAT_VALIDER', url: `${A}/commandes/{id}/valider`, statuts: ['BROUILLON', 'SOUMISE'] },
    { cle: 'receptionner', libelle: 'Créer la réception', icone: 'local_shipping', permission: 'RECEPTIONS_CREER', url: `${A}/commandes/{id}/receptionner`, statuts: ['VALIDEE', 'PARTIELLEMENT_RECUE'] }
  ],
  receptions: [
    { cle: 'valider', libelle: 'Valider (entrée en stock)', icone: 'inventory', permission: 'RECEPTIONS_VALIDER', url: `${A}/receptions/{id}/valider`, statuts: ['BROUILLON'], requete: [fk('entrepotId', 'Entrepôt de destination', 'entrepots')] }
  ],
  factures_fournisseurs: [
    { cle: 'valider', libelle: 'Valider et comptabiliser', icone: 'verified', permission: 'FACTURES_FOURNISSEURS_VALIDER', url: `${A}/factures/{id}/valider`, statuts: ['RECUE', 'BROUILLON', 'A_VERIFIER'] },
    { cle: 'regler', libelle: 'Régler', icone: 'payments', permission: 'PAIEMENTS_EXECUTER', url: `${A}/factures/{id}/regler`, statuts: ['COMPTABILISEE', 'PARTIELLEMENT_PAYEE'],
      corps: [...TRESOR, montant('montant', 'Montant (vide = solde)'), date('date', 'Date du règlement')] }
  ],
  factures_clients: [
    { cle: 'valider', libelle: 'Valider et comptabiliser', icone: 'verified', permission: 'FACTURES_CLIENTS_VALIDER', url: '/api/v1/ventes/operations/factures/{id}/valider', statuts: ['BROUILLON', 'SOUMISE'] }
  ],
  encaissements_clients: [
    { cle: 'valider', libelle: "Valider l'encaissement", icone: 'verified', permission: 'ENCAISSEMENTS_CLIENTS_VALIDER', url: '/api/v1/ventes/operations/encaissements/{id}/valider', statuts: ['BROUILLON'] }
  ],
  mouvements_stock: [
    { cle: 'valider', libelle: 'Valider le mouvement', icone: 'verified', permission: 'MOUVEMENTS_STOCK_VALIDER', url: '/api/v1/stocks/operations/mouvements/{id}/valider', statuts: ['BROUILLON', 'SOUMIS'] }
  ],
  inventaires_stock: [
    { cle: 'preparer', libelle: 'Préparer les lignes (stock théorique)', icone: 'playlist_add', permission: 'INVENTAIRES_STOCK_MODIFIER', url: '/api/v1/stocks/operations/inventaires/{id}/preparer', statuts: ['BROUILLON'] },
    { cle: 'valider', libelle: 'Valider (ajustements)', icone: 'verified', permission: 'INVENTAIRES_STOCK_VALIDER', url: '/api/v1/stocks/operations/inventaires/{id}/valider' }
  ],
  immobilisations: [
    { cle: 'service', libelle: 'Mettre en service', icone: 'play_circle', permission: 'IMMOBILISATIONS_MODIFIER', url: '/api/v1/patrimoine/operations/immobilisations/{id}/mettre-en-service', statuts: ['BROUILLON', 'ACQUIS'], requete: [date('date', 'Date de mise en service')] },
    { cle: 'plan', libelle: "Générer le plan d'amortissement", icone: 'timeline', permission: 'IMMOBILISATIONS_AMORTIR', url: '/api/v1/patrimoine/operations/immobilisations/{id}/plan' },
    { cle: 'ceder', libelle: 'Céder / réformer', icone: 'sell', permission: 'SORTIES_IMMOBILISATIONS_CREER', url: '/api/v1/patrimoine/operations/immobilisations/{id}/ceder', danger: true,
      corps: [date('date', 'Date de sortie', true), montant('prix', 'Prix de cession'), fk('acquereurId', 'Acquéreur', 'tiers'), { name: 'motif', label: 'Motif', type: 'text', required: true }] }
  ],
  lots_paie: [
    { cle: 'calculer', libelle: 'Calculer la paie', icone: 'calculate', permission: 'LOTS_PAIE_CALCULER', url: '/api/v1/paie/operations/lots/{id}/calculer', statuts: ['BROUILLON', 'CALCULE'] },
    { cle: 'recap', libelle: 'Récapitulatif', icone: 'summarize', permission: 'LOTS_PAIE_CONSULTER', url: '', route: '/app/paie/lots/{id}' },
    { cle: 'valider', libelle: 'Valider', icone: 'verified', permission: 'LOTS_PAIE_VALIDER', url: '/api/v1/paie/operations/lots/{id}/valider', statuts: ['CALCULE'] },
    { cle: 'comptabiliser', libelle: 'Comptabiliser', icone: 'account_balance', permission: 'LOTS_PAIE_COMPTABILISER', url: '/api/v1/paie/operations/lots/{id}/comptabiliser', statuts: ['VALIDE'] },
    { cle: 'payer', libelle: 'Payer les salaires', icone: 'payments', permission: 'LOTS_PAIE_PAYER', url: '/api/v1/paie/operations/lots/{id}/payer', statuts: ['VALIDE'], corps: [...TRESOR, date('datePaiement', 'Date de paiement')] }
  ],
  bulletins_paie: [
    { cle: 'pdf', libelle: 'Imprimer le bulletin (PDF)', icone: 'picture_as_pdf', permission: 'BULLETINS_PAIE_IMPRIMER', url: '/api/v1/paie/operations/bulletins/{id}/pdf', methode: 'GET', telechargement: true }
  ],
  demandes_conges: [
    { cle: 'soumettre', libelle: 'Soumettre', icone: 'send', permission: 'DEMANDES_CONGES_SOUMETTRE', url: '/api/v1/rh/operations/demandes-conges/{id}/soumettre', statuts: ['BROUILLON', 'REJETEE'] },
    { cle: 'approuver', libelle: 'Approuver', icone: 'thumb_up', permission: 'DEMANDES_CONGES_APPROUVER', url: '/api/v1/rh/operations/demandes-conges/{id}/approuver', statuts: ['SOUMISE'] },
    { cle: 'rejeter', libelle: 'Rejeter', icone: 'block', permission: 'DEMANDES_CONGES_REJETER', url: '/api/v1/rh/operations/demandes-conges/{id}/rejeter', corps: 'motif', danger: true, statuts: ['SOUMISE'] }
  ],
  prets_personnel: [
    { cle: 'accorder', libelle: "Accorder et générer l'échéancier", icone: 'handshake', permission: 'PRETS_PERSONNEL_MODIFIER', url: '/api/v1/rh/operations/prets/{id}/accorder', statuts: ['DEMANDE'],
      requete: [montant('montant', 'Montant accordé'), date('premiereEcheance', 'Première échéance')] }
  ],
  employes: [
    { cle: 'fiche', libelle: 'Fiche employé', icone: 'badge', permission: 'EMPLOYES_CONSULTER', url: '', route: '/app/rh/employes/{id}' }
  ],
  declarations_sociales: [
    { cle: 'valider', libelle: 'Valider', icone: 'verified', permission: 'DECLARATIONS_SOCIALES_VALIDER', url: '/api/v1/declaration/operations/sociales/{id}/valider', statuts: ['BROUILLON', 'EN_PREPARATION', 'A_VALIDER'] },
    { cle: 'transmettre', libelle: 'Marquer comme transmise', icone: 'outgoing_mail', permission: 'DECLARATIONS_SOCIALES_VALIDER', url: '/api/v1/declaration/operations/sociales/{id}/transmettre', statuts: ['VALIDEE'], requete: [texte('reference', 'Référence de dépôt')] }
  ],
  declarations_fiscales: [
    { cle: 'valider', libelle: 'Valider', icone: 'verified', permission: 'DECLARATIONS_FISCALES_VALIDER', url: '/api/v1/declaration/operations/fiscales/{id}/valider', statuts: ['BROUILLON', 'EN_PREPARATION', 'A_VALIDER'] },
    { cle: 'transmettre', libelle: 'Marquer comme transmise', icone: 'outgoing_mail', permission: 'DECLARATIONS_FISCALES_VALIDER', url: '/api/v1/declaration/operations/fiscales/{id}/transmettre', statuts: ['VALIDEE'], requete: [texte('reference', 'Référence de dépôt')] }
  ],
  exercices_budgetaires: [
    { cle: 'trimestres', libelle: 'Générer les 4 trimestres', icone: 'date_range', permission: 'PERIODES_BUDGETAIRES_CREER', url: '/api/v1/exercice/exercices-budgetaires/{id}/generer-trimestres', confirmation: 'Générer les périodes trimestrielles de cet exercice (T1, T2, T3, T4) à partir de ses dates ? Les périodes existantes de cet exercice seront remplacées.' }
  ],
  periodes_budgetaires: [
    { cle: 'cloturer', libelle: 'Clôturer le trimestre', icone: 'lock', permission: 'PERIODES_BUDGETAIRES_CLOTURER', url: '/api/v1/exercice/periodes-budgetaires/{id}/cloturer', corps: 'motifOptionnel', statuts: ['OUVERTE', 'ROUVERTE'] },
    { cle: 'rouvrir', libelle: 'Rouvrir le trimestre', icone: 'lock_open', permission: 'PERIODES_BUDGETAIRES_ROUVRIR', url: '/api/v1/exercice/periodes-budgetaires/{id}/rouvrir', corps: 'motif', danger: true, statuts: ['CLOTUREE'] }
  ],
  journaux_comptables: [
    { cle: 'fiche', libelle: 'Voir la fiche du journal', icone: 'info', permission: 'JOURNAUX_COMPTABLES_CONSULTER', url: '', route: '/app/r/journaux_comptables/{id}' }
  ],
  exercices_comptables: [
    { cle: 'redecouper', libelle: 'Redécouper les périodes (trimestres)', icone: 'view_week', permission: 'PERIODES_COMPTABLES_CREER', url: '/api/v1/comptabilite/cloture/exercices/{id}/regenerer-periodes', statuts: ['OUVERT'], confirmation: 'Refaire le découpage de cet exercice selon ses dates et le paramètre PERIODICITE_PERIODES_COMPTABLES (trimestres par défaut) ? Les pièces déjà saisies sont reportées sur la nouvelle période qui contient leur date.' },
    { cle: 'periodes', libelle: 'Générer les périodes', icone: 'calendar_month', permission: 'PERIODES_COMPTABLES_CREER', url: '/api/v1/comptabilite/cloture/exercices/{id}/generer-periodes', statuts: ['OUVERT'], confirmation: 'Générer les périodes de cet exercice (mensuelles ou trimestrielles selon le paramétrage) à partir de ses dates ?' },
    { cle: 'controle', libelle: 'Contrôles de clôture', icone: 'rule', permission: 'COMPTABILITE_ETATS_CONSULTER', url: '', route: '/app/comptabilite/cloture?exercice={id}' },
    { cle: 'rouvrir', libelle: "Rouvrir l'exercice", icone: 'lock_open', permission: 'EXERCICES_COMPTABLES_ROUVRIR', url: '/api/v1/comptabilite/cloture/exercices/{id}/rouvrir', corps: 'motif', danger: true, statuts: ['CLOTURE'] }
  ],
  periodes_comptables: [
    { cle: 'cloturer', libelle: 'Clôturer la période', icone: 'lock', permission: 'PERIODES_COMPTABLES_CLOTURER', url: '/api/v1/comptabilite/cloture/periodes/{id}/cloturer', corps: 'motifOptionnel', statuts: ['OUVERTE'] },
    { cle: 'rouvrir', libelle: 'Rouvrir la période', icone: 'lock_open', permission: 'PERIODES_COMPTABLES_ROUVRIR', url: '/api/v1/comptabilite/cloture/periodes/{id}/rouvrir', corps: 'motif', danger: true, statuts: ['CLOTUREE'] }
  ],
  lettrages: [
    { cle: 'delettrer', libelle: 'Délettrer', icone: 'link_off', permission: 'LETTRAGES_DELETTRER', url: '/api/v1/comptabilite/lettrage/{id}/delettrer', danger: true, confirmation: 'Supprimer ce lettrage ?' }
  ],
  modeles_ecritures: [
    { cle: 'appliquer', libelle: 'Générer une pièce depuis ce modèle', icone: 'auto_fix_high', permission: 'PIECES_COMPTABLES_CREER', url: `${C}/modeles/{id}/appliquer`,
      corps: [montant('montant', 'Montant de base', true), date('datePiece', 'Date de la pièce'), texte('libelle', 'Libellé'), fk('tiersId', 'Tiers', 'tiers')] }
  ],
  tranches_financement: [
    { cle: 'recevoir', libelle: 'Encaisser la tranche', icone: 'savings', permission: 'TRANCHES_FINANCEMENT_MODIFIER', url: '/api/v1/projets/suivi/tranches/{id}/recevoir', statuts: ['PREVUE', 'EN_ATTENTE'],
      corps: [date('dateReception', 'Date de réception'), montant('montant', 'Montant reçu (vide = prévu)'), ...TRESOR, fk('compteProduitId', 'Compte de produit', 'comptes_comptables'), texte('reference', 'Référence')] }
  ],
  projets: [
    { cle: 'suivi', libelle: 'Tableau de bord du projet', icone: 'dashboard', permission: 'PROJETS_CONSULTER', url: '', route: '/app/projets/suivi/{id}' }
  ],
  activites_projet: [
    { cle: 'maj', libelle: "Mettre à jour l'avancement", icone: 'trending_up', permission: 'ACTIVITES_PROJET_MODIFIER', url: '/api/v1/projets/suivi/activites/{id}',
      corps: [montant('realisation', 'Réalisation (valeur de l’indicateur)'), { name: 'statut', label: 'Statut', type: 'enum', options: ['PLANIFIEE', 'EN_COURS', 'TERMINEE', 'SUSPENDUE', 'ANNULEE'] }] }
  ],
  projets_previsions: [
    { cle: 'recalculer', libelle: 'Recalculer les totaux', icone: 'calculate', permission: 'PROJETS_PREVISIONS_MODIFIER', url: '/api/v1/previsions/operations/projets/{id}/recalculer' },
    { cle: 'synthese', libelle: 'Rentabilité (VAN, TRI)', icone: 'query_stats', permission: 'PROJETS_PREVISIONS_CONSULTER', url: '', route: '/app/previsions/synthese/{id}' }
  ],
  emprunts_echeances: [
    { cle: 'payer', libelle: "Payer l'échéance", icone: 'payments', permission: 'EMPRUNTS_ECHEANCES_MODIFIER', url: '/api/v1/previsions/operations/echeances/{id}/payer', statuts: ['A_PAYER', 'EN_RETARD'],
      corps: [date('datePaiement', 'Date de paiement'), ...TRESOR] }
  ],
  documents: [
    { cle: 'telecharger', libelle: 'Télécharger', icone: 'download', permission: 'DOCUMENTS_TELECHARGER', url: '/api/v1/ged/operations/documents/{id}/telecharger', methode: 'GET', telechargement: true },
    { cle: 'signer', libelle: 'Signer électroniquement', icone: 'draw', permission: 'SIGNATURES_ELECTRONIQUES_SIGNER', url: '/api/v1/signature/operations/documents/{id}/signer', corps: [{ name: 'motif', label: 'Motif / qualité de signature', type: 'text' }] }
  ],
  signatures_electroniques: [
    { cle: 'verifier', libelle: "Vérifier l'intégrité", icone: 'verified_user', permission: 'SIGNATURES_ELECTRONIQUES_CONSULTER', url: '/api/v1/signature/operations/signatures/{id}/verifier', methode: 'GET' }
  ],
  workflow_instances: [
    { cle: 'traiter', libelle: 'Traiter (décision)', icone: 'gavel', permission: 'WORKFLOW_INSTANCES_TRAITER', url: '/api/v1/workflow/operations/instances/{id}/traiter', statuts: ['EN_COURS'],
      corps: [{ name: 'decision', label: 'Décision', type: 'enum', required: true, options: ['APPROUVER', 'REJETER', 'RETOURNER'] }, { name: 'commentaire', label: 'Commentaire', type: 'text' }] }
  ],
  utilisateurs: [
    { cle: 'roles', libelle: 'Rôles et habilitations', icone: 'admin_panel_settings', permission: 'UTILISATEUR_ROLES_CONSULTER', url: '', route: '/app/administration/utilisateurs/{id}/roles' },
    { cle: 'reinit', libelle: 'Réinitialiser le mot de passe', icone: 'password', permission: 'UTILISATEURS_REINITIALISER_MOT_DE_PASSE', url: '/api/v1/organisation/administration/utilisateurs/{id}/reinitialiser-mot-de-passe', confirmation: 'Un mot de passe temporaire sera généré et toutes les sessions de l’utilisateur seront fermées.' },
    { cle: 'bloquer', libelle: 'Bloquer le compte', icone: 'lock_person', permission: 'UTILISATEURS_BLOQUER', url: '/api/v1/organisation/administration/utilisateurs/{id}/bloquer', danger: true, statuts: ['ACTIF', 'INACTIF'], confirmation: 'Bloquer ce compte et fermer ses sessions ?' },
    { cle: 'debloquer', libelle: 'Débloquer le compte', icone: 'lock_open', permission: 'UTILISATEURS_BLOQUER', url: '/api/v1/organisation/administration/utilisateurs/{id}/debloquer', statuts: ['BLOQUE'] },
    { cle: 'desactiver', libelle: 'Désactiver le compte', icone: 'person_off', permission: 'UTILISATEURS_MODIFIER', url: '/api/v1/organisation/administration/utilisateurs/{id}/desactiver', danger: true, statuts: ['ACTIF'], confirmation: 'Désactiver ce compte ? L’utilisateur ne pourra plus se connecter et ses sessions seront fermées.' },
    { cle: 'activer', libelle: 'Réactiver le compte', icone: 'person_add', permission: 'UTILISATEURS_MODIFIER', url: '/api/v1/organisation/administration/utilisateurs/{id}/activer', statuts: ['INACTIF'] }
  ],
  delegations: [
    { cle: 'approuver', libelle: 'Approuver la délégation', icone: 'task_alt', permission: 'DELEGATIONS_MODIFIER', url: '/api/v1/organisation/delegations/{id}/approuver', statuts: ['EN_ATTENTE'], confirmation: 'Approuver cette délégation ? Le délégataire pourra agir à la place du délégant pendant la période indiquée.' },
    { cle: 'annuler', libelle: 'Annuler la délégation', icone: 'cancel', permission: 'DELEGATIONS_MODIFIER', url: '/api/v1/organisation/delegations/{id}/annuler', danger: true, statuts: ['EN_ATTENTE', 'ACTIVE'], confirmation: 'Annuler cette délégation ? Elle cessera immédiatement de produire ses effets.' }
  ],
  roles: [
    { cle: 'matrice', libelle: 'Matrice des permissions', icone: 'grid_on', permission: 'ROLES_CONSULTER', url: '', route: '/app/administration/roles/{id}/permissions' }
  ],
  elements_corbeille: [
    { cle: 'restaurer', libelle: "Restaurer l'élément", icone: 'restore_from_trash', permission: 'ELEMENTS_CORBEILLE_RESTAURER', url: '/api/v1/audit/corbeille/{id}/restaurer' }
  ]
};

/** Tables pour lesquelles un écran métier remplace le formulaire générique de création. */
export const ECRANS_CREATION: Record<string, string> = {
  pieces_comptables: '/app/comptabilite/saisie/nouvelle'
};
