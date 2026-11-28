import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ResourceTableComponent } from '../crud/resource-table.component';
import { DateFrPipe } from '../../shared/pipes/date-fr.pipe';

/** Notifications de l'utilisateur et alertes de l'entité. */
@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [...MATERIAL, PageHeaderComponent, EmptyStateComponent, ResourceTableComponent, DateFrPipe],
  template: `
    <app-page-header title="Notifications et alertes" icon="notifications">
      <mat-slide-toggle [checked]="nonLues()" (change)="nonLues.set($event.checked); page = 0; charger()">Non lues uniquement</mat-slide-toggle>
      <button mat-stroked-button (click)="toutLire()"><mat-icon>done_all</mat-icon> Tout marquer comme lu</button>
      @if (auth.has('REGLES_ALERTES_MODIFIER')) { <button mat-stroked-button (click)="verifier()"><mat-icon>notification_important</mat-icon> Vérifier les alertes</button> }
    </app-page-header>
    <mat-tab-group mat-stretch-tabs="false">
      <mat-tab label="Mes notifications ({{ total() }} non lues)">
        <div class="liste">
          @for (n of liste(); track n.id) {
            <div class="notif card" [class.nonlue]="!n.date_lecture" (click)="ouvrir(n)">
              <mat-icon [class]="n.type_notification?.toLowerCase()">{{ icone(n.type_notification) }}</mat-icon>
              <div class="corps"><b>{{ n.titre }}</b><span>{{ n.message }}</span><small>{{ n.created_at | dateFr: true }}</small></div>
              @if (!n.date_lecture) { <span class="point"></span> }
            </div>
          } @empty { <app-empty icon="notifications_off" title="Aucune notification"></app-empty> }
          @if (liste().length >= 20 * (page + 1)) { <button mat-button (click)="page = page + 1; charger(true)">Charger plus</button> }
        </div>
      </mat-tab>
      @if (auth.has('ALERTES_CONSULTER')) {
        <mat-tab label="Alertes de l'entité"><ng-template matTabContent><div style="padding:14px 0"><app-resource-table table="alertes"></app-resource-table></div></ng-template></mat-tab>
      }
    </mat-tab-group>`,
  styles: [`.liste { display:flex; flex-direction:column; gap:8px; padding:14px 0; max-width:900px; }
    .notif { display:flex; gap:14px; align-items:flex-start; cursor:pointer; padding:14px; } .notif.nonlue { border-left:4px solid var(--accent); }
    .corps { flex:1; display:flex; flex-direction:column; gap:2px; } .corps small { color:var(--text-muted); font-size:.75rem; }
    .point { width:10px; height:10px; border-radius:50%; background:var(--accent); margin-top:6px; }
    mat-icon.avertissement { color:var(--warning); } mat-icon.erreur { color:var(--danger); } mat-icon.succes { color:var(--success); } mat-icon.info, mat-icon.action_requise { color:var(--accent); }`]
})
export class NotificationsPage implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  auth = inject(AuthService);
  readonly liste = signal<any[]>([]);
  readonly total = signal(0);
  readonly nonLues = signal(false);
  page = 0;

  ngOnInit(): void {
    this.charger();
  }

  charger(ajout = false): void {
    this.api.get<any>('/api/v1/notification/centre', { page: this.page, taille: 20, nonLues: this.nonLues() }).subscribe(r => {
      this.liste.set(ajout ? [...this.liste(), ...(r.elements ?? [])] : r.elements ?? []);
      this.total.set(r.nonLues ?? 0);
    });
  }

  icone(t: string): string {
    return ({ SUCCES: 'check_circle', AVERTISSEMENT: 'warning', ERREUR: 'error', ACTION_REQUISE: 'pending_actions' } as Record<string, string>)[t] ?? 'info';
  }

  ouvrir(n: any): void {
    this.api.post(`/api/v1/notification/centre/${n.id}/lue`, {}, undefined, true).subscribe(() => {
      n.date_lecture = new Date().toISOString();
      this.total.update(x => Math.max(0, x - 1));
    });
    if (n.lien_interne) { this.router.navigateByUrl(String(n.lien_interne).startsWith('/app') ? n.lien_interne : '/app' + n.lien_interne); }
  }

  toutLire(): void {
    this.api.post('/api/v1/notification/centre/tout-lire').subscribe(() => { this.page = 0; this.charger(); });
  }

  verifier(): void {
    this.api.post('/api/v1/notification/centre/alertes/verifier').subscribe(() => this.charger());
  }
}
