import { Routes } from '@angular/router';
import { authGuard, permissionGuard, sessionGuard, visiteurGuard } from './core/auth/auth.guards';
import { ShellComponent } from './layout/shell.component';

const P = (...permissions: string[]) => ({ canActivate: [permissionGuard], data: { permissions } });

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'app/tableau-de-bord' },
  { path: 'connexion', canActivate: [visiteurGuard], loadComponent: () => import('./features/auth/login.page').then(m => m.LoginPage), title: 'Connexion — CEFORE-RUSI' },
  { path: 'mot-de-passe-oublie', loadComponent: () => import('./features/auth/mot-de-passe-oublie.page').then(m => m.MotDePasseOubliePage), title: 'Mot de passe oublié' },
  { path: 'reinitialiser-mot-de-passe', loadComponent: () => import('./features/auth/reinitialiser.page').then(m => m.ReinitialiserPage), title: 'Réinitialisation' },
  { path: 'changer-mot-de-passe', canActivate: [sessionGuard], loadComponent: () => import('./features/auth/changer-mot-de-passe.page').then(m => m.ChangerMotDePassePage), title: 'Changer le mot de passe' },
  {
    path: 'app', component: ShellComponent, canActivate: [authGuard], children: [
      { path: '', pathMatch: 'full', redirectTo: 'tableau-de-bord' },
      { path: 'tableau-de-bord', loadComponent: () => import('./features/dashboard/dashboard.page').then(m => m.DashboardPage), title: 'Tableau de bord — CEFORE-RUSI' },
      { path: 'acces-refuse', loadComponent: () => import('./features/acces-refuse.page').then(m => m.AccesRefusePage), title: 'Accès refusé' },

      { path: 'm/:module', loadComponent: () => import('./features/crud/module.page').then(m => m.ModulePage) },
      { path: 'r/:table', loadComponent: () => import('./features/crud/resource-list.page').then(m => m.ResourceListPage) },
      { path: 'r/:table/:id', loadComponent: () => import('./features/crud/resource-detail.page').then(m => m.ResourceDetailPage) },

      { path: 'comptabilite/saisie', ...P('PIECES_COMPTABLES_CONSULTER'), loadComponent: () => import('./features/comptabilite/saisie-liste.page').then(m => m.SaisieListePage), title: 'Saisie comptable' },
      { path: 'comptabilite/saisie/:id', ...P('PIECES_COMPTABLES_CONSULTER', 'PIECES_COMPTABLES_CREER'), loadComponent: () => import('./features/comptabilite/saisie-piece.page').then(m => m.SaisiePiecePage), title: 'Pièce comptable' },
      { path: 'rapports/canevas', loadComponent: () => import('./features/rapports/canevas.page').then(m => m.CanevasPage), title: 'Canevas CEFORE-RUSI' },
      { path: 'comptabilite/etats', ...P('COMPTABILITE_ETATS_CONSULTER'), loadComponent: () => import('./features/comptabilite/etats.page').then(m => m.EtatsPage), title: 'États comptables' },
      { path: 'comptabilite/etats-financiers', ...P('COMPTABILITE_ETATS_CONSULTER'), loadComponent: () => import('./features/comptabilite/etats-financiers.page').then(m => m.EtatsFinanciersPage), title: 'États financiers' },
      { path: 'comptabilite/lettrage', ...P('LETTRAGES_CONSULTER', 'LETTRAGES_LETTRER'), loadComponent: () => import('./features/comptabilite/lettrage.page').then(m => m.LettragePage), title: 'Lettrage' },
      { path: 'comptabilite/cloture', ...P('EXERCICES_COMPTABLES_CONSULTER'), loadComponent: () => import('./features/comptabilite/cloture.page').then(m => m.CloturePage), title: 'Clôtures' },
      { path: 'comptabilite/import', ...P('PIECES_COMPTABLES_IMPORTER', 'COMPTES_COMPTABLES_CREER'), loadComponent: () => import('./features/comptabilite/import.page').then(m => m.ImportComptablePage), title: 'Imports comptables' },

      { path: 'budget/execution', ...P('BUDGET_EXECUTION_CONSULTER'), loadComponent: () => import('./features/budget/execution.page').then(m => m.ExecutionBudgetairePage), title: 'Exécution budgétaire' },
      { path: 'tresorerie/position', ...P('MOUVEMENTS_TRESORERIE_CONSULTER'), loadComponent: () => import('./features/tresorerie/position.page').then(m => m.PositionTresoreriePage), title: 'Position de trésorerie' },
      { path: 'tresorerie/rapprochement', ...P('RAPPROCHEMENTS_BANCAIRES_CONSULTER'), loadComponent: () => import('./features/tresorerie/rapprochement.page').then(m => m.RapprochementPage), title: 'Rapprochement bancaire' },
      { path: 'tresorerie/rapprochement/:id', ...P('RAPPROCHEMENTS_BANCAIRES_CONSULTER'), loadComponent: () => import('./features/tresorerie/rapprochement.page').then(m => m.RapprochementPage), title: 'État de rapprochement' },
      { path: 'paie/lots/:id', ...P('LOTS_PAIE_CONSULTER'), loadComponent: () => import('./features/paie/lot-paie.page').then(m => m.LotPaiePage), title: 'Lot de paie' },
      { path: 'rh/effectifs', ...P('EMPLOYES_CONSULTER'), loadComponent: () => import('./features/rh/effectifs.page').then(m => m.EffectifsPage), title: 'Ressources humaines' },
      { path: 'rh/employes/:id', ...P('EMPLOYES_CONSULTER'), loadComponent: () => import('./features/rh/fiche-employe.page').then(m => m.FicheEmployePage), title: 'Fiche employé' },
      { path: 'rh/demandes-conges', redirectTo: 'r/demandes_conges' },
      { path: 'stocks/etat', ...P('ARTICLES_CONSULTER'), loadComponent: () => import('./features/stocks/etat-stocks.page').then(m => m.EtatStocksPage), title: 'État des stocks' },
      { path: 'patrimoine/amortissements', ...P('AMORTISSEMENTS_CONSULTER'), loadComponent: () => import('./features/patrimoine/amortissements.page').then(m => m.AmortissementsPage), title: 'Amortissements' },
      { path: 'declarations', ...P('DECLARATIONS_FISCALES_CONSULTER', 'DECLARATIONS_SOCIALES_CONSULTER'), loadComponent: () => import('./features/declarations/declarations.page').then(m => m.DeclarationsPage), title: 'Déclarations' },
      { path: 'projets/suivi', ...P('PROJETS_CONSULTER'), loadComponent: () => import('./features/projets/portefeuille.page').then(m => m.PortefeuillePage), title: 'Portefeuille de projets' },
      { path: 'projets/suivi/:id', ...P('PROJETS_CONSULTER'), loadComponent: () => import('./features/projets/suivi-projet.page').then(m => m.SuiviProjetPage), title: 'Suivi de projet' },
      { path: 'previsions/echeancier', ...P('EMPRUNTS_ECHEANCES_CONSULTER'), loadComponent: () => import('./features/previsions/echeancier.page').then(m => m.EcheancierPage), title: 'Échéancier' },
      { path: 'previsions/synthese/:id', ...P('PROJETS_PREVISIONS_CONSULTER'), loadComponent: () => import('./features/previsions/synthese.page').then(m => m.SynthesePage), title: 'Rentabilité' },
      { path: 'workflow/taches', loadComponent: () => import('./features/workflow/taches.page').then(m => m.TachesPage), title: 'Mes tâches' },
      { path: 'ged', ...P('DOCUMENTS_CONSULTER'), loadComponent: () => import('./features/ged/ged.page').then(m => m.GedPage), title: 'Documents' },
      { path: 'notifications', loadComponent: () => import('./features/notifications/notifications.page').then(m => m.NotificationsPage), title: 'Notifications' },
      { path: 'notification/alertes', redirectTo: 'notifications' },
      { path: 'administration/securite', ...P('UTILISATEURS_CONSULTER', 'SESSIONS_UTILISATEURS_CONSULTER'), loadComponent: () => import('./features/admin/securite.page').then(m => m.SecuritePage), title: 'Sécurité' },
      { path: 'administration/roles/:id/permissions', ...P('ROLES_CONSULTER', 'ADMIN_GERER_PERMISSIONS'), loadComponent: () => import('./features/admin/role-permissions.page').then(m => m.RolePermissionsPage), title: 'Permissions du rôle' },
      { path: 'administration/utilisateurs/:id/roles', ...P('UTILISATEUR_ROLES_CONSULTER'), loadComponent: () => import('./features/admin/utilisateur-roles.page').then(m => m.UtilisateurRolesPage), title: 'Rôles utilisateur' },
      { path: 'profil', loadComponent: () => import('./features/profil/profil.page').then(m => m.ProfilPage), title: 'Mon profil' }
    ]
  },
  { path: '**', redirectTo: 'app/tableau-de-bord' }
];
