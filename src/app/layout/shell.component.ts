import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { filter, interval, startWith, switchMap, catchError, of, Subscription } from 'rxjs';
import { MATERIAL } from '../shared/material';
import { AuthService } from '../core/auth/auth.service';
import { ContextService } from '../core/context/context.service';
import { ApiService } from '../core/api/api.service';
import { Registry } from '../core/metadata/resource-registry';
import { ECRANS_MODULES, Ecran } from './navigation';
import { ThemeService } from '../core/services/theme.service';
import { DateFrPipe } from '../shared/pipes/date-fr.pipe';

interface MenuModule { key: string; label: string; icon: string; ecrans: Ecran[]; tables: { table: string; label: string }[]; }

/** Coque applicative : menu latéral par module, sélecteurs de contexte, notifications, profil. */
@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FormsModule, ...MATERIAL, DateFrPipe],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss'
})
export class ShellComponent implements OnInit, OnDestroy {
  auth = inject(AuthService);
  ctx = inject(ContextService);
  theme = inject(ThemeService);
  private api = inject(ApiService);
  private router = inject(Router);
  private bp = inject(BreakpointObserver);
  private subs: Subscription[] = [];

  readonly mobile = signal(false);
  readonly ouvert = signal(true);
  readonly filtreMenu = signal('');
  readonly moduleOuvert = signal<string | null>(null);
  readonly nonLues = signal(0);
  readonly notifications = signal<Record<string, any>[]>([]);
  rechercheGlobale = '';

  readonly menu = computed<MenuModule[]>(() => {
    this.auth.user();
    const f = this.filtreMenu().trim().toLowerCase();
    return Registry.modules().map(m => {
      const ecrans = (ECRANS_MODULES[m.key] ?? []).filter(e => !e.permissions || this.auth.hasAny(...e.permissions));
      const tables = m.tables.map(t => Registry.get(t)!).filter(r => this.auth.can(r.permission, 'CONSULTER')).map(r => ({ table: r.table, label: r.label }));
      return { key: m.key, label: m.label, icon: m.icon, ecrans, tables };
    }).map(m => f ? { ...m, ecrans: m.ecrans.filter(e => e.libelle.toLowerCase().includes(f)), tables: m.tables.filter(t => t.label.toLowerCase().includes(f)) } : m)
      .filter(m => m.ecrans.length + m.tables.length > 0 && (!f || m.ecrans.length + m.tables.length > 0));
  });

  readonly suggestions = computed(() => {
    const tout: { libelle: string; lien: string; icone: string; groupe: string }[] = [];
    for (const m of this.menu()) {
      m.ecrans.forEach(e => tout.push({ libelle: e.libelle, lien: e.lien + (e.params ? '?' + new URLSearchParams(e.params).toString() : ''), icone: e.icone, groupe: m.label }));
      m.tables.forEach(t => tout.push({ libelle: t.label, lien: '/app/r/' + t.table, icone: 'table_view', groupe: m.label }));
    }
    return tout;
  });

  filtrees(): { libelle: string; lien: string; icone: string; groupe: string }[] {
    const q = this.rechercheGlobale.toLowerCase().trim();
    if (!q) { return []; }
    return this.suggestions().filter(s => s.libelle.toLowerCase().includes(q) || s.groupe.toLowerCase().includes(q)).slice(0, 12);
  }

  ngOnInit(): void {
    this.subs.push(this.bp.observe('(max-width: 1024px)').subscribe(r => {
      this.mobile.set(r.matches);
      this.ouvert.set(!r.matches);
    }));
    this.subs.push(this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe((e) => {
      if (this.mobile()) { this.ouvert.set(false); }
      const m = /\/app\/(?:m|r)\/([^/?]+)/.exec((e as NavigationEnd).urlAfterRedirects);
      if (m) {
        const mod = Registry.get(m[1])?.module ?? m[1];
        this.moduleOuvert.set(mod);
      }
    }));
    this.subs.push(interval(60000).pipe(startWith(0), switchMap(() => this.api.get<number>('/api/v1/notification/centre/non-lues').pipe(catchError(() => of(0)))))
      .subscribe(n => this.nonLues.set(n ?? 0)));
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  basculerModule(k: string): void {
    this.moduleOuvert.set(this.moduleOuvert() === k ? null : k);
  }

  chargerNotifications(): void {
    this.api.get<any>('/api/v1/notification/centre', { page: 0, taille: 8 }).subscribe(r => {
      this.notifications.set(r?.elements ?? []);
      this.nonLues.set(r?.nonLues ?? 0);
    });
  }

  lireNotification(n: Record<string, any>): void {
    this.api.post(`/api/v1/notification/centre/${n['id']}/lue`, {}, undefined, true).subscribe(() => this.chargerNotifications());
    if (n['lien_interne']) { this.router.navigateByUrl(String(n['lien_interne']).startsWith('/app') ? n['lien_interne'] : '/app' + n['lien_interne']); }
  }

  toutLire(): void {
    this.api.post('/api/v1/notification/centre/tout-lire', {}).subscribe(() => this.chargerNotifications());
  }

  aller(lien: string): void {
    this.rechercheGlobale = '';
    this.router.navigateByUrl(lien);
  }

  entiteChange(id: number): void {
    this.ctx.changerEntite(id);
  }
}
