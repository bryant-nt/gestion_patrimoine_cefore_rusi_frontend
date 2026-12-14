import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiService, Params } from '../../core/api/api.service';
import { ContextService } from '../../core/context/context.service';
import { NotifyService } from '../../core/services/notify.service';
import { Registry } from '../../core/metadata/resource-registry';
import { DonneesCanevas, remplirCanevas } from './canevas-excel';

/**
 * Bouton « Exporter » des listes : chaque liste sort au format du canevas CEFORE-RUSI correspondant
 * (même présentation que les modèles remis : titres, colonnes, totaux, signatures).
 * Les listes sans canevas gardent l'export Excel lisible habituel.
 */
export const CANEVAS_PAR_TABLE: Record<string, string> = {
  // Une liste n'a un canevas que si le canevas décrit les mêmes données que la liste ;
  // sinon l'export Excel habituel de la liste est conservé (journaux, plans, budgets, tiers…).
  // paramétrage et administration
  utilisateurs: 'ADM-01', roles: 'ADM-02', historique_audit: 'ADM-03',
  periodes_comptables: 'ADM-04', taux_change: 'ADM-05',
  // comptabilité générale
  comptes_comptables: 'CPT-01', pieces_comptables: 'CPT-02', pieces_comptables_lignes: 'CPT-04',
  // budget
  lignes_budgetaires: 'BUD-01', executions_budgetaires: 'BUD-02', engagements_budgetaires: 'BUD-04',
  // trésorerie
  mouvements_caisse: 'TRE-01', operations_bancaires: 'TRE-02', rapprochements_bancaires: 'TRE-03',
  avances: 'TRE-07', inventaires_caisses: 'TRE-08',
  // comptabilité analytique
  centres_couts: 'ANA-01', repartitions_couts: 'ANA-05', affectations_analytiques: 'ANA-06', couts_production: 'ANA-03',
  // achats
  demandes_achat: 'ACH-01', offres_fournisseurs: 'ACH-02', commandes_achat: 'ACH-03', receptions: 'ACH-04',
  factures_fournisseurs: 'ACH-05', tiers_fournisseurs: 'ACH-06', dettes_fournisseurs: 'ACH-07', ordres_paiement: 'ACH-08',
  contrats_fournisseurs: 'ACH-09',
  // patrimoine et inventaire
  immobilisations: 'PAT-01', mouvements_immobilisations: 'PAT-02', amortissements: 'PAT-03', sorties_immobilisations: 'PAT-05',
  inventaires_physiques: 'PAT-07', affectations_immobilisations: 'PAT-10', categories_articles: 'INV-03',
  // production, ventes, stocks
  ordres_production: 'PRO-01', factures_clients: 'VEN-01', commandes_clients: 'VEN-02',
  articles: 'INV-01', mouvements_stock: 'STO-02', inventaires_stock: 'STO-03',
  // personnel et paie
  employes: 'PAI-01', bulletins_paie: 'PAI-04', etats_paie: 'PAI-02', paiements_salaires: 'PAI-06', cotisations_paie: 'PAI-05',
  prets_personnel: 'PAI-08', demandes_conges: 'PAI-03', presences: 'PRS-04', heures_supplementaires: 'PRS-02', evaluations_personnel: 'EVA-01',
  // suivi et documents
  activites_projet: 'SUI-01', documents: 'PRC-03'
};

/** Filtres des listes → paramètres des canevas. */
const RENOMMAGE: Record<string, string> = {
  clientId: 'tiersId', fournisseurId: 'tiersId', tiersId: 'tiersId', journalComptableId: 'journalId', journalId: 'journalId',
  caisseId: 'caisseId', compteBancaireId: 'compteBancaireId', periodePaieId: 'periodePaieId', articleId: 'articleId',
  immobilisationId: 'immobilisationId', bailleurId: 'bailleurId', ordreProductionId: 'ordreProductionId',
  pieceComptableId: 'pieceId', factureClientId: 'factureId'
};

@Injectable({ providedIn: 'root' })
export class CanevasExportService {
  private api = inject(ApiService);
  private http = inject(HttpClient);
  private ctx = inject(ContextService);
  private notify = inject(NotifyService);
  private modele: ArrayBuffer | null = null;

  /** Code du canevas d'une liste (null = export habituel). mouvements_tresorerie : livre de caisse / de banque. */
  pour(table: string): string | null {
    return table === 'mouvements_tresorerie' ? 'TRE-01/02' : (CANEVAS_PAR_TABLE[table] ?? null);
  }

  /** Paramètres du canevas à partir des filtres de la liste (dates « …From / …To » → du / au). */
  parametres(filtres: Params): Params {
    const p: Params = { exerciceId: this.ctx.exerciceComptableId() };
    for (const [k, v] of Object.entries(filtres)) {
      if (v === null || v === undefined || v === '') { continue; }
      if (k.endsWith('From') && !p['du']) { p['du'] = v; continue; }
      if (k.endsWith('To') && !p['au']) { p['au'] = v; continue; }
      if (RENOMMAGE[k]) { p[RENOMMAGE[k]] = v; }
    }
    return p;
  }

  /** Export d'une liste au format canevas. */
  async exporterListe(table: string, filtres: Params): Promise<void> {
    const p = this.parametres(filtres);
    if (table !== 'mouvements_tresorerie') {
      await this.telecharger(CANEVAS_PAR_TABLE[table], p);
      return;
    }
    // mouvements de trésorerie : un livre de caisse par caisse et un livre de banque par compte bancaire concernés
    if (p['caisseId']) { await this.telecharger('TRE-01', p); return; }
    if (p['compteBancaireId']) { await this.telecharger('TRE-02', p); return; }
    const lignes = await firstValueFrom(this.api.page<Record<string, any>>(Registry.get('mouvements_tresorerie')!.path,
      { ...filtres, page: 0, size: 2000 }));
    const caisses = [...new Set(lignes.content.map(r => r['caisseId']).filter(x => !!x))];
    const banques = [...new Set(lignes.content.map(r => r['compteBancaireId']).filter(x => !!x))];
    if (caisses.length === 0 && banques.length === 0) {
      this.notify.error('Aucun mouvement à exporter.');
      return;
    }
    for (const c of caisses) { await this.telecharger('TRE-01', { ...p, caisseId: c }); }
    for (const b of banques) { await this.telecharger('TRE-02', { ...p, compteBancaireId: b }); }
  }

  /** Remplit le modèle du canevas avec les données de l'ERP et télécharge le fichier. */
  async telecharger(code: string, p: Params): Promise<number> {
    const [donnees, modele, ExcelJS] = await Promise.all([
      firstValueFrom(this.api.get<DonneesCanevas>(`/api/v1/rapports/canevas/${code}`, p)),
      this.chargerModele(),
      import('exceljs').then((m: any) => m.default ?? m)
    ]);
    const buf = await remplirCanevas(ExcelJS, modele, donnees);
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const precision = (donnees.precisions ?? '').match(/^(?:Caisse|Compte bancaire) : ([^ —]+)/);
    a.download = `${code}${precision ? '_' + precision[1] : ''}_${(donnees.entete?.date ?? '').split('/').reverse().join('-')}.xlsx`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    this.notify.success(`${code} téléchargé (${donnees.lignes.length} ligne(s)).`);
    return donnees.lignes.length;
  }

  private async chargerModele(): Promise<ArrayBuffer> {
    if (!this.modele) {
      this.modele = await firstValueFrom(this.http.get('canevas/canevas-cefore-rusi.xlsx', { responseType: 'arraybuffer' }));
    }
    return this.modele;
  }
}
