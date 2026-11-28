import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { DialogService } from '../../core/services/dialog.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { DateFrPipe, isoDateTime } from '../../shared/pipes/date-fr.pipe';

interface Affectation { roleId: number; code?: string; nom?: string; entiteId: number | null; entite?: string; dateDebut: string | null; dateFin: string | null; }

/** Rôles d'un utilisateur : rôles datés, limités éventuellement à une entité. */
@Component({
  selector: 'app-utilisateur-roles',
  standalone: true,
  imports: [...MATERIAL, PageHeaderComponent, EmptyStateComponent, DateFrPipe],
  template: `
    <app-page-header [title]="'Habilitations de ' + (u()?.prenom || '') + ' ' + (u()?.nom || '')" icon="admin_panel_settings" [subtitle]="u()?.nomUtilisateur"
                     [crumbs]="[{ label: 'Organisation & sécurité', link: '/app/m/organisation' }, { label: 'Utilisateurs', link: '/app/r/utilisateurs' }, { label: 'Rôles' }]">
      @if (auth.has('UTILISATEUR_ROLES_MODIFIER')) {
        <button mat-stroked-button (click)="ajouter()"><mat-icon>add</mat-icon> Ajouter un rôle</button>
        <button mat-flat-button color="primary" (click)="enregistrer()"><mat-icon>save</mat-icon> Enregistrer</button>
      }
    </app-page-header>
    <div class="card">
      <table class="etat"><thead><tr><th>Rôle</th><th>Libellé</th><th>Entité</th><th>Du</th><th>Au</th><th></th></tr></thead>
        <tbody>@for (a of roles(); track $index; let i = $index) {
          <tr><td><b>{{ a.code }}</b></td><td>{{ a.nom }}</td><td>{{ a.entite || 'Toutes les entités autorisées' }}</td><td>{{ a.dateDebut | dateFr }}</td><td>{{ a.dateFin | dateFr }}</td>
            <td class="num">@if (auth.has('UTILISATEUR_ROLES_MODIFIER')) {<button mat-icon-button class="danger" (click)="retirer(i)"><mat-icon>delete</mat-icon></button>}</td></tr>
        }</tbody></table>
      @if (!roles().length) { <app-empty icon="person_off" title="Aucun rôle : l'utilisateur ne peut rien faire"></app-empty> }
    </div>`
})
export class UtilisateurRolesPage implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private dialogs = inject(DialogService);
  auth = inject(AuthService);
  id = 0;
  readonly u = signal<any>(null);
  readonly roles = signal<Affectation[]>([]);

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    forkJoin({ u: this.api.get<any>(`/api/v1/organisation/utilisateurs/${this.id}`), r: this.api.get<any[]>(`/api/v1/organisation/administration/utilisateurs/${this.id}/roles`) })
      .subscribe(x => {
        this.u.set(x.u);
        this.roles.set((x.r ?? []).map(r => ({ roleId: r.role_id, code: r.code, nom: r.nom, entiteId: r.entite_id, entite: r.entite, dateDebut: r.date_debut, dateFin: r.date_fin })));
      });
  }

  ajouter(): void {
    this.dialogs.formulaire<any>({ titre: 'Attribuer un rôle', icone: 'add_moderator', valider: 'Ajouter', champs: [
      { name: 'roleId', label: 'Rôle', type: 'fk', fk: 'roles', required: true },
      { name: 'entiteId', label: 'Limité à l’entité (optionnel)', type: 'fk', fk: 'entites' },
      { name: 'dateDebut', label: 'À partir du', type: 'date' }, { name: 'dateFin', label: "Jusqu'au (optionnel)", type: 'date' }] })
      .subscribe(v => forkJoin({ r: this.api.get<any>(`/api/v1/organisation/roles/${v.roleId}`), e: v.entiteId ? this.api.get<any>(`/api/v1/organisation/entites/${v.entiteId}`) : this.api.get<any>(`/api/v1/organisation/roles/${v.roleId}`) })
        .subscribe(x => this.roles.update(l => [...l, { roleId: v.roleId, code: x.r.code, nom: x.r.nom, entiteId: v.entiteId, entite: v.entiteId ? x.e.nom : undefined, dateDebut: v.dateDebut, dateFin: v.dateFin }])));
  }

  retirer(i: number): void {
    this.roles.update(l => l.filter((_, j) => j !== i));
  }

  enregistrer(): void {
    const corps = this.roles().map(r => ({ roleId: r.roleId, entiteId: r.entiteId, dateDebut: r.dateDebut ? isoDateTime(String(r.dateDebut).slice(0, 10) + 'T00:00:00') : null,
      dateFin: r.dateFin ? isoDateTime(String(r.dateFin).slice(0, 10) + 'T23:59:59') : null }));
    this.api.put(`/api/v1/organisation/administration/utilisateurs/${this.id}/roles`, corps).subscribe();
  }
}
