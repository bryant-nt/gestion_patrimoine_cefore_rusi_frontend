import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { DialogService } from '../../core/services/dialog.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { ResourceTableComponent } from '../crud/resource-table.component';
import { HasPermDirective } from '../../shared/directives/has-perm.directive';

interface Journal { id: number; code: string; libelle: string; typeJournal: string; }

/** Saisie par journal (à la manière de Sage) : choix du journal, brouillard, pièces comptabilisées. */
@Component({
  selector: 'app-saisie-liste',
  standalone: true,
  imports: [...MATERIAL, PageHeaderComponent, ResourceTableComponent, HasPermDirective],
  template: `
    <app-page-header title="Saisie des écritures" icon="edit_note" subtitle="Choisissez un journal, saisissez au brouillard puis validez : la comptabilisation attribue le numéro définitif."
                     [crumbs]="[{ label: 'Comptabilité générale', link: '/app/m/comptabilite' }, { label: 'Saisie' }]">
      <button mat-stroked-button *appPerm="'ECRITURES_RECURRENTES_CREER'" (click)="recurrentes()"><mat-icon>event_repeat</mat-icon> Générer les récurrentes</button>
      <button mat-stroked-button *appPerm="'PIECES_COMPTABLES_COMPTABILISER'" (click)="comptabiliserLot()"><mat-icon>done_all</mat-icon> Comptabiliser le brouillard approuvé</button>
      <button mat-flat-button color="primary" *appPerm="'PIECES_COMPTABLES_CREER'" (click)="nouvelle()"><mat-icon>add</mat-icon> Nouvelle pièce</button>
    </app-page-header>
    <div class="layout">
      <aside class="journaux card">
        <div class="j-titre">Journaux</div>
        <button class="j" [class.actif]="journal() === null" (click)="choisir(null)"><span class="code">∗</span><span>Tous les journaux</span></button>
        @for (j of journaux(); track j.id) {
          <button class="j" [class.actif]="journal() === j.id" (click)="choisir(j.id)"><span class="code">{{ j.code }}</span><span>{{ j.libelle }}</span></button>
        }
      </aside>
      <section class="pieces">
        <mat-button-toggle-group [value]="vue()" (change)="vue.set($event.value); filtrer()" class="vues">
          <mat-button-toggle value="brouillard"><mat-icon>draft</mat-icon> Brouillard</mat-button-toggle>
          <mat-button-toggle value="comptabilisees"><mat-icon>verified</mat-icon> Comptabilisées</mat-button-toggle>
          <mat-button-toggle value="toutes"><mat-icon>list</mat-icon> Toutes</mat-button-toggle>
        </mat-button-toggle-group>
        <app-resource-table #tbl table="pieces_comptables" [fixe]="fixe()"></app-resource-table>
      </section>
    </div>`,
  styles: [`.layout { display:grid; grid-template-columns:260px 1fr; gap:16px; align-items:start; }
    .journaux { padding:10px; position:sticky; top:84px; max-height:calc(100vh - 110px); overflow:auto; }
    .j-titre { font-size:.74rem; text-transform:uppercase; letter-spacing:.05em; color:var(--text-muted); padding:6px 8px; }
    .j { display:flex; gap:10px; align-items:center; width:100%; text-align:left; padding:9px 10px; border:none; background:none; border-radius:10px; cursor:pointer; color:var(--text); font:inherit; font-size:.88rem; }
    .j:hover { background:var(--surface-2); } .j.actif { background:var(--accent-soft); color:var(--accent); font-weight:600; }
    .code { min-width:42px; font-weight:700; font-family:ui-monospace, monospace; color:var(--accent); }
    .vues { margin-bottom:12px; }
    @media (max-width: 1000px) { .layout { grid-template-columns:1fr; } .journaux { position:static; max-height:none; display:flex; flex-wrap:wrap; gap:4px; } .j { width:auto; } .j-titre { width:100%; } }`]
})
export class SaisieListePage implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  private dialogs = inject(DialogService);
  auth = inject(AuthService);
  @ViewChild('tbl') tbl?: ResourceTableComponent;
  readonly journaux = signal<Journal[]>([]);
  readonly journal = signal<number | null>(null);
  readonly vue = signal<'brouillard' | 'comptabilisees' | 'toutes'>('brouillard');
  readonly fixe = signal<Record<string, unknown>>({});

  ngOnInit(): void {
    this.api.page<Journal>('/api/v1/comptabilite/journaux-comptables', { size: 100, estActif: true, sort: 'code,asc' }).subscribe(p => this.journaux.set(p.content));
    this.filtrer();
  }

  choisir(id: number | null): void {
    this.journal.set(id);
    this.filtrer();
  }

  filtrer(): void {
    const f: Record<string, unknown> = {};
    if (this.journal()) { f['journalId'] = this.journal(); }
    if (this.vue() === 'comptabilisees') { f['statut'] = 'COMPTABILISEE,EXTOURNEE'; }
    if (this.vue() === 'brouillard') { f['statut'] = 'BROUILLON,SOUMISE,CONTROLEE,APPROUVEE,REJETEE'; }
    this.fixe.set(f);
  }

  nouvelle(): void {
    this.router.navigate(['/app/comptabilite/saisie/nouvelle'], { queryParams: this.journal() ? { journal: this.journal() } : {} });
  }

  comptabiliserLot(): void {
    const p: Record<string, any> = { statut: 'APPROUVEE', size: 500 };
    if (this.journal()) { p['journalId'] = this.journal(); }
    this.api.page<{ id: number }>('/api/v1/comptabilite/pieces-comptables', p).subscribe(page => {
      const ids = page.content.map(x => x.id);
      if (!ids.length) { this.dialogs.confirmer({ titre: 'Comptabilisation', message: 'Aucune pièce approuvée à comptabiliser.', confirmer: 'OK' }).subscribe(); return; }
      this.dialogs.confirmer({ titre: 'Comptabiliser le lot', message: `${ids.length} pièce(s) approuvée(s) seront comptabilisées dans l'ordre chronologique. Cette opération est définitive.`, confirmer: 'Comptabiliser' })
        .subscribe(() => this.api.post('/api/v1/comptabilite/saisie/comptabiliser-lot', { ids }).subscribe(() => this.tbl?.charger()));
    });
  }

  recurrentes(): void {
    this.api.post('/api/v1/comptabilite/saisie/recurrentes/executer').subscribe(() => this.tbl?.charger());
  }
}
