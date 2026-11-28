import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { Registry } from '../../core/metadata/resource-registry';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

interface Perm { id: number; code: string; nom: string; module: string; action: string; ressource: string; }
interface LigneMatrice { ressource: string; libelle: string; actions: Record<string, Perm>; }

const ACTIONS_BASE = ['CONSULTER', 'CREER', 'MODIFIER', 'SUPPRIMER', 'EXPORTER'];

/** Matrice des permissions d'un rôle : ressources × actions (consulter, créer, modifier, supprimer, exporter, actions métier). */
@Component({
  selector: 'app-role-permissions',
  standalone: true,
  imports: [FormsModule, RouterLink, ...MATERIAL, PageHeaderComponent],
  template: `
    <app-page-header [title]="'Permissions du rôle ' + (role()?.code || '')" icon="admin_panel_settings" [subtitle]="role()?.nom"
                     [crumbs]="[{ label: 'Organisation & sécurité', link: '/app/m/organisation' }, { label: 'Rôles', link: '/app/r/roles' }, { label: 'Matrice' }]">
      <span class="compteur">{{ selection().size }} / {{ catalogue().length }} permissions</span>
      @if (modifiable()) { <button mat-flat-button color="primary" (click)="enregistrer()" [disabled]="!modifie()"><mat-icon>save</mat-icon> Enregistrer</button> }
    </app-page-header>
    @if (role()?.code === 'SUPER_ADMIN') { <div class="info card"><mat-icon>shield</mat-icon> Le super-administrateur dispose implicitement de toutes les permissions.</div> }
    <div class="card filtre">
      <mat-form-field subscriptSizing="dynamic"><mat-icon matPrefix>search</mat-icon><mat-label>Filtrer les ressources</mat-label><input matInput [(ngModel)]="filtre"></mat-form-field>
      <mat-form-field subscriptSizing="dynamic"><mat-label>Module</mat-label><mat-select [(ngModel)]="module"><mat-option value="">Tous</mat-option>
        @for (m of modules(); track m) { <mat-option [value]="m">{{ libModule(m) }}</mat-option> }</mat-select></mat-form-field>
      @if (modifiable()) {
        <button mat-button (click)="profil('lecture')"><mat-icon>visibility</mat-icon> Lecture seule (filtrées)</button>
        <button mat-button (click)="profil('tout')"><mat-icon>done_all</mat-icon> Tout cocher (filtrées)</button>
        <button mat-button (click)="profil('rien')"><mat-icon>remove_done</mat-icon> Tout décocher (filtrées)</button>
      }
    </div>
    @for (m of groupes(); track m.module) {
      <div class="card bloc">
        <h3 class="card-title">{{ libModule(m.module) }}</h3>
        <div class="table-scroll"><table class="etat matrice">
          <thead><tr><th>Ressource</th>@for (a of actionsBase; track a) {<th class="c">{{ a.toLowerCase() }}</th>}<th>Actions métier</th></tr></thead>
          <tbody>@for (l of m.lignes; track l.ressource) {
            <tr><td><b>{{ l.libelle }}</b></td>
              @for (a of actionsBase; track a) {
                <td class="c">@if (l.actions[a]; as p) {<mat-checkbox [checked]="selection().has(p.id)" [disabled]="!modifiable()" (change)="basculer(p.id)"></mat-checkbox>}</td>
              }
              <td class="metier">@for (p of extras(l); track p.id) {<mat-checkbox [checked]="selection().has(p.id)" [disabled]="!modifiable()" (change)="basculer(p.id)">{{ p.action.toLowerCase().replaceAll('_', ' ') }}</mat-checkbox>}</td>
            </tr>
          }</tbody>
        </table></div>
      </div>
    }`,
  styles: [`.compteur { color:var(--text-muted); font-size:.88rem; } .info { display:flex; gap:10px; align-items:center; margin-bottom:12px; color:var(--accent); }
    .filtre { display:flex; gap:12px; align-items:center; flex-wrap:wrap; margin-bottom:14px; position:sticky; top:72px; z-index:4; }
    .bloc { margin-bottom:14px; } .c { text-align:center !important; width:90px; } .metier { display:flex; gap:4px 12px; flex-wrap:wrap; }`]
})
export class RolePermissionsPage implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  auth = inject(AuthService);
  id = 0;
  actionsBase = ACTIONS_BASE;
  filtre = '';
  module = '';
  readonly role = signal<any>(null);
  readonly catalogue = signal<Perm[]>([]);
  readonly selection = signal(new Set<number>());
  readonly initial = signal(new Set<number>());
  readonly modifiable = computed(() => this.auth.has('ADMIN_GERER_PERMISSIONS') && this.role()?.code !== 'SUPER_ADMIN');
  readonly modifie = computed(() => {
    const a = this.selection(); const b = this.initial();
    return a.size !== b.size || [...a].some(x => !b.has(x));
  });
  readonly modules = computed(() => [...new Set(this.catalogue().map(p => p.module))]);
  readonly lignes = computed<LigneMatrice[]>(() => {
    const parRes = new Map<string, LigneMatrice>();
    for (const p of this.catalogue()) {
      const cle = p.ressource || p.code;
      if (!parRes.has(cle)) {
        parRes.set(cle, { ressource: cle, libelle: Registry.get(cle.toLowerCase())?.label ?? p.nom ?? cle, actions: {} });
      }
      parRes.get(cle)!.actions[p.action || p.code] = p;
    }
    return [...parRes.values()];
  });

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    forkJoin({
      role: this.api.get<any>(`/api/v1/organisation/roles/${this.id}`),
      cat: this.api.get<Perm[]>('/api/v1/organisation/administration/permissions'),
      sel: this.api.get<number[]>(`/api/v1/organisation/administration/roles/${this.id}/permissions`)
    }).subscribe(r => {
      this.role.set(r.role);
      this.catalogue.set(Array.isArray(r.cat) ? r.cat : []);
      this.selection.set(new Set(Array.isArray(r.sel) ? r.sel : []));
      this.initial.set(new Set(Array.isArray(r.sel) ? r.sel : []));
    });
  }

  groupes(): { module: string; lignes: LigneMatrice[] }[] {
    const f = this.filtre.trim().toLowerCase();
    const res = new Map<string, LigneMatrice[]>();
    for (const l of this.lignes()) {
      const p = Object.values(l.actions)[0];
      if (this.module && p.module !== this.module) { continue; }
      if (f && !l.libelle.toLowerCase().includes(f) && !l.ressource.toLowerCase().includes(f)) { continue; }
      if (!res.has(p.module)) { res.set(p.module, []); }
      res.get(p.module)!.push(l);
    }
    return [...res.entries()].map(([module, lignes]) => ({ module, lignes }));
  }

  extras(l: LigneMatrice): Perm[] {
    return Object.entries(l.actions).filter(([a]) => !ACTIONS_BASE.includes(a)).map(([, p]) => p);
  }

  libModule(m: string): string {
    return Registry.module(m)?.label ?? m;
  }

  basculer(id: number): void {
    const s = new Set(this.selection());
    if (s.has(id)) { s.delete(id); } else { s.add(id); }
    this.selection.set(s);
  }

  profil(type: 'lecture' | 'tout' | 'rien'): void {
    const s = new Set(this.selection());
    for (const g of this.groupes()) {
      for (const l of g.lignes) {
        for (const [a, p] of Object.entries(l.actions)) {
          if (type === 'rien') { s.delete(p.id); }
          else if (type === 'tout') { s.add(p.id); }
          else if (a === 'CONSULTER' || a === 'EXPORTER') { s.add(p.id); } else { s.delete(p.id); }
        }
      }
    }
    this.selection.set(s);
  }

  enregistrer(): void {
    this.api.put(`/api/v1/organisation/administration/roles/${this.id}/permissions`, { ids: [...this.selection()] }).subscribe(() => this.initial.set(new Set(this.selection())));
  }
}
