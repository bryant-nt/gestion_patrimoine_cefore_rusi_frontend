import { FieldMeta } from '../../core/metadata/resource.model';
import { humaniser } from '../../core/metadata/resource-registry';
import { formatMontant } from '../pipes/montant.pipe';
import { formatDateFr } from '../pipes/date-fr.pipe';

/** Formate une valeur brute selon le type du champ. */
export function formatValeur(v: unknown, f?: Pick<FieldMeta, 'type'> | null): string {
  if (v === null || v === undefined || v === '') { return ''; }
  switch (f?.type) {
    case 'decimal': return formatMontant(v);
    case 'int': return String(v);
    case 'date': return formatDateFr(v);
    case 'datetime': return formatDateFr(v, true);
    case 'bool': return v ? 'Oui' : 'Non';
    case 'enum': return humaniser(v);
    default: return typeof v === 'object' ? JSON.stringify(v) : String(v);
  }
}

/** Devine le format d'une colonne d'un résultat brut (états, tableaux métier). */
export function formatAuto(cle: string, v: unknown): string {
  if (v === null || v === undefined || v === '') { return ''; }
  if (typeof v === 'boolean') { return v ? 'Oui' : 'Non'; }
  if (typeof v === 'number' || (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v) && /montant|solde|debit|credit|total|brut|net|valeur|prix|cout|dotation|engage|liquide|paye|ordonnance|disponible|capital|interet|frais|recu|depenses|budget|ecart|tresorerie|produits|charges|resultat|amortissement|j0a30|j31a60|j61a90|plus90|nonEchu|encaissement|decaissement|entrees|sorties|position|cotisation|retenue|gain|impot/i.test(cle))) {
    if (/^(id|.*Id|.*_id|nombre|annee|niveau|ordre|numero.*|classe|jours.*|quantite.*|taux.*|effectif.*)$/i.test(cle)) { return String(v); }
    return formatMontant(v);
  }
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) { return formatDateFr(v, v.length > 10 && /date_?heure|_at$|At$|connexion|evenement|generation|action|envoi|lecture/i.test(cle)); }
  if (typeof v === 'object') { return JSON.stringify(v); }
  return String(v);
}

export function estNumerique(cle: string, v: unknown): boolean {
  return (typeof v === 'number' || (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v))) && !/^(id|.*Id|.*_id|annee|ordre|classe|numero.*)$/i.test(cle);
}

export function libelleCle(cle: string): string {
  const s = cle.replace(/_/g, ' ').replace(/([a-z])([A-Z0-9])/g, '$1 $2').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
