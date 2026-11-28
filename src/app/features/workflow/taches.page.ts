import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { DialogService } from '../../core/services/dialog.service';
import { Registry } from '../../core/metadata/resource-registry';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { DateFrPipe } from '../../shared/pipes/date-fr.pipe';

/** Corbeille de validation : tâches en attente de l'utilisateur (rôle, affectation, délégation). */
@Component({
  selector: 'app-taches',
  standalone: true,
  imports: [...MATERIAL, PageHeaderComponent, EmptyStateComponent, DateFrPipe],
  template: `
    <app-page-header title="Mes tâches" icon="task" subtitle="Documents en attente de votre décision dans les circuits de validation">
      <button mat-icon-button (click)="charger()" matTooltip="Actualiser"><mat-icon>refresh</mat-icon></button>
    </app-page-header>
    <div class="taches">
      @for (t of taches(); track t.id) {
        <div class="tache card" [class.retard]="enRetard(t)">
          <div class="t-head"><span class="badge">{{ libelle(t.table_source) }}</span>@if (enRetard(t)) {<span class="pill ko">En retard</span>}</div>
          <h3>{{ t.workflow }}</h3>
          <p>Étape : <b>{{ t.etape }}</b> · Réf. {{ t.reference_instance }}</p>
          <p class="muted">Soumis par {{ t.initiateur }} le {{ t.date_demarrage | dateFr: true }}</p>
          @if (t.commentaire) { <p class="com">« {{ t.commentaire }} »</p> }
          <div class="t-actions">
            <button mat-button (click)="voir(t)"><mat-icon>visibility</mat-icon> Consulter</button>
            <span class="sp"></span>
            <button mat-stroked-button (click)="decider(t, 'RETOURNER')"><mat-icon>undo</mat-icon> Retourner</button>
            <button mat-stroked-button class="danger" (click)="decider(t, 'REJETER')"><mat-icon>block</mat-icon> Rejeter</button>
            <button mat-flat-button color="primary" (click)="decider(t, 'APPROUVER')"><mat-icon>check</mat-icon> Approuver</button>
          </div>
        </div>
      } @empty { <app-empty icon="task_alt" title="Aucune tâche en attente" text="Vous êtes à jour : les nouvelles demandes de validation apparaîtront ici."></app-empty> }
    </div>`,
  styles: [`.taches { display:grid; grid-template-columns:repeat(auto-fill, minmax(380px, 1fr)); gap:14px; }
    .tache h3 { margin:6px 0 4px; } .tache p { margin:2px 0; font-size:.88rem; } .tache.retard { border-color:#fca5a5; }
    .t-head { display:flex; justify-content:space-between; } .badge { background:var(--accent-soft); color:var(--accent); padding:3px 10px; border-radius:999px; font-size:.75rem; font-weight:600; }
    .com { font-style:italic; color:var(--text-muted); } .t-actions { display:flex; gap:8px; margin-top:12px; flex-wrap:wrap; align-items:center; } .sp { flex:1; }`]
})
export class TachesPage implements OnInit {
  private api = inject(ApiService);
  private dialogs = inject(DialogService);
  private router = inject(Router);
  readonly taches = signal<any[]>([]);

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.api.get<any[]>('/api/v1/workflow/operations/mes-taches').subscribe(t => this.taches.set(t ?? []));
  }

  libelle(table: string): string {
    return Registry.get(table)?.label ?? table;
  }

  enRetard(t: any): boolean {
    if (!t.delai_heures || !t.date_demarrage) { return false; }
    return Date.now() - new Date(t.date_demarrage).getTime() > Number(t.delai_heures) * 3600000;
  }

  voir(t: any): void {
    this.router.navigate(['/app/r', t.table_source, t.enregistrement_id]);
  }

  decider(t: any, decision: 'APPROUVER' | 'REJETER' | 'RETOURNER'): void {
    const libelles = { APPROUVER: 'Approuver', REJETER: 'Rejeter', RETOURNER: 'Retourner pour correction' };
    this.dialogs.confirmer({ titre: libelles[decision], message: `${t.workflow} — étape « ${t.etape} »`, motif: decision === 'APPROUVER' ? 'optionnel' : 'obligatoire',
      danger: decision === 'REJETER', confirmer: libelles[decision] })
      .subscribe(r => this.api.post(`/api/v1/workflow/operations/instances/${t.id}/traiter`, { decision, commentaire: r.motif }).subscribe(() => this.charger()));
  }
}
