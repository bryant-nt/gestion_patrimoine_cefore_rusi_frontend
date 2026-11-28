import { Component, Input } from '@angular/core';
import { humaniser } from '../../core/metadata/resource-registry';

const VERT = ['ACTIF', 'ACTIVE', 'VALIDE', 'VALIDEE', 'APPROUVE', 'APPROUVEE', 'COMPTABILISEE', 'COMPTABILISE', 'PAYE', 'PAYEE', 'OUVERT', 'OUVERTE', 'SIGNEE',
  'CONFIRME', 'CONFIRMEE', 'EXECUTE', 'EXECUTEE', 'RECUE', 'TERMINEE', 'SUCCES', 'RAPPROCHE', 'EN_SERVICE', 'TRAITEE', 'TRANSMISE', 'CONFORME', 'SOLDE', 'SOLDEE'];
const ORANGE = ['SOUMISE', 'SOUMIS', 'EN_COURS', 'CONTROLEE', 'EN_ATTENTE', 'A_VALIDER', 'EN_VALIDATION', 'CALCULE', 'AUTORISE', 'PARTIELLEMENT_PAYEE',
  'PARTIELLEMENT_RECUE', 'NOUVELLE', 'A_PAYER', 'PREVUE', 'PLANIFIEE', 'EN_PREPARATION', 'DEMANDE', 'EN_CALCUL', 'AVERTISSEMENT', 'NON_RAPPROCHE'];
const ROUGE = ['REJETEE', 'REJETE', 'ANNULEE', 'ANNULE', 'BLOQUE', 'INACTIF', 'EXTOURNEE', 'ECHEC', 'ERREUR', 'EXPIREE', 'CLOTURE', 'CLOTUREE', 'FERMEE',
  'CEDEE', 'REFORMEE', 'CRITIQUE', 'ERROR', 'FATAL'];

/** Pastille colorée d'un statut. */
@Component({
  selector: 'app-status',
  standalone: true,
  template: `@if (value) {<span class="chip" [attr.data-c]="couleur">{{ libelle }}</span>}`,
  styles: [`
    .chip { display:inline-flex; align-items:center; gap:6px; padding:3px 10px; border-radius:999px; font-size:.74rem; font-weight:600; white-space:nowrap; background:var(--surface-2); color:var(--text-muted); }
    .chip::before { content:''; width:6px; height:6px; border-radius:50%; background:currentColor; }
    .chip[data-c=vert] { background:#dcfce7; color:#047857 } .chip[data-c=orange] { background:#fef3c7; color:#b45309 }
    .chip[data-c=rouge] { background:#fee2e2; color:#b91c1c } .chip[data-c=bleu] { background:#dbeafe; color:#1d4ed8 }
    :host-context(.dark-theme) .chip[data-c=vert] { background:#064e3b; color:#6ee7b7 } :host-context(.dark-theme) .chip[data-c=orange] { background:#78350f; color:#fcd34d }
    :host-context(.dark-theme) .chip[data-c=rouge] { background:#7f1d1d; color:#fca5a5 } :host-context(.dark-theme) .chip[data-c=bleu] { background:#1e3a8a; color:#93c5fd }
  `]
})
export class StatusChipComponent {
  @Input() value: unknown;

  get libelle(): string {
    return humaniser(this.value);
  }

  get couleur(): string {
    const v = String(this.value ?? '').toUpperCase();
    if (VERT.includes(v)) { return 'vert'; }
    if (ORANGE.includes(v)) { return 'orange'; }
    if (ROUGE.includes(v)) { return 'rouge'; }
    return v === 'BROUILLON' ? 'gris' : 'bleu';
  }
}
