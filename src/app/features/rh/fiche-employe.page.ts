import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusChipComponent } from '../../shared/components/status-chip.component';
import { AutoTableComponent } from '../../shared/components/auto-table.component';
import { MontantPipe } from '../../shared/pipes/montant.pipe';
import { DateFrPipe } from '../../shared/pipes/date-fr.pipe';

/** Fiche employé consolidée : identité, contrat, affectation, rémunération, congés, derniers bulletins. */
@Component({
  selector: 'app-fiche-employe',
  standalone: true,
  imports: [...MATERIAL, RouterLink, PageHeaderComponent, StatusChipComponent, AutoTableComponent, MontantPipe, DateFrPipe],
  template: `
    @if (f(); as f) {
      <app-page-header [title]="f.employe.prenom + ' ' + f.employe.nom" icon="badge" [subtitle]="'Matricule ' + f.employe.matricule"
                       [crumbs]="[{ label: 'Ressources humaines', link: '/app/m/rh' }, { label: 'Employés', link: '/app/r/employes' }, { label: 'Fiche' }]">
        <app-status [value]="f.employe.statut"></app-status>
        <a mat-stroked-button [routerLink]="['/app/r/employes', f.employe.id]"><mat-icon>edit</mat-icon> Données détaillées</a>
      </app-page-header>
      <div class="grid-3">
        <div class="card id"><div class="av">{{ (f.employe.prenom?.[0] || '') + (f.employe.nom?.[0] || '') }}</div>
          <dl><dt>Naissance</dt><dd>{{ f.employe.date_naissance | dateFr }}</dd><dt>Sexe</dt><dd>{{ f.employe.sexe }}</dd><dt>Téléphone</dt><dd>{{ f.employe.telephone }}</dd>
            <dt>E-mail</dt><dd>{{ f.employe.email_professionnel || f.employe.email_personnel }}</dd><dt>Recrutement</dt><dd>{{ f.employe.date_recrutement | dateFr }}</dd></dl></div>
        <div class="card"><h3 class="card-title">Contrat actif</h3>
          @if (f.contratActif?.[0]; as c) { <dl><dt>N°</dt><dd>{{ c.numero_contrat }}</dd><dt>Type</dt><dd>{{ c.type_contrat }}</dd><dt>Début</dt><dd>{{ c.date_debut | dateFr }}</dd><dt>Fin</dt><dd>{{ c.date_fin | dateFr }}</dd></dl> }
          @else { <p class="muted">Aucun contrat actif</p> }
          <h3 class="card-title" style="margin-top:12px">Salaire de base</h3><div class="sal">{{ f.salaireActuel?.[0]?.nouveau_salaire_base | montant }}</div></div>
        <div class="card"><h3 class="card-title">Affectation</h3>
          @if (f.affectation?.[0]; as a) { <dl><dt>Service</dt><dd>{{ a.service }}</dd><dt>Poste</dt><dd>{{ a.poste }}</dd><dt>Depuis</dt><dd>{{ a.date_debut | dateFr }}</dd></dl> }
          @else { <p class="muted">Aucune affectation</p> }</div>
      </div>
      <div class="grid-2" style="margin-top:16px">
        <div class="card"><h3 class="card-title">Congés</h3><app-auto-table [rows]="f.conges || []" [colonnes]="['annee', 'type_conge', 'jours_acquis', 'jours_pris', 'jours_reportes', 'jours_restants']"></app-auto-table></div>
        <div class="card"><h3 class="card-title">Derniers bulletins</h3><app-auto-table [rows]="f.derniersBulletins || []" [colonnes]="['numero_bulletin', 'periode', 'salaire_brut', 'salaire_net', 'statut']"></app-auto-table></div>
      </div>
      <div class="card" style="margin-top:16px"><h3 class="card-title">Historique des rémunérations</h3>
        <app-auto-table [rows]="f.historiqueRemunerations || []" [colonnes]="['date_effet', 'ancien_salaire_base', 'nouveau_salaire_base', 'motif']"></app-auto-table></div>
    }`,
  styles: [`.id { display:flex; gap:16px; } .av { width:64px; height:64px; border-radius:18px; display:grid; place-items:center; color:#fff; font-size:1.4rem; font-weight:700; background:linear-gradient(135deg, #2563eb, #7c3aed); flex-shrink:0; }
    dl { display:grid; grid-template-columns:auto 1fr; gap:6px 14px; margin:0; } dt { color:var(--text-muted); font-size:.82rem; } dd { margin:0; font-weight:500; }
    .sal { font-size:1.5rem; font-weight:700; color:var(--text-strong); }`]
})
export class FicheEmployePage implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  readonly f = signal<any>(null);

  ngOnInit(): void {
    this.api.get<any>(`/api/v1/rh/operations/employes/${this.route.snapshot.paramMap.get('id')}/fiche`).subscribe(f => this.f.set(f));
  }
}
