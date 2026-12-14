import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { map } from 'rxjs';
import { Registry } from '../../core/metadata/resource-registry';
import { AuthService } from '../../core/auth/auth.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { ECRANS_MODULES } from '../../layout/navigation';

/** Page d'accueil d'un module : écrans métier et toutes les tables accessibles. */
@Component({
  selector: 'app-module-page',
  standalone: true,
  imports: [PageHeaderComponent, RouterLink, MatIconModule],
  template: `
    @if (module(); as m) {
      <app-page-header [title]="m.label" [icon]="m.icon" subtitle="Écrans métier et données de référence du module"></app-page-header>
      @if (ecrans().length) {
        <h3 class="sec">Opérations</h3>
        <div class="tiles">
          @for (e of ecrans(); track e.lien) {
            <a class="tile op" [routerLink]="e.lien" [queryParams]="e.params ?? null"><mat-icon>{{ e.icone }}</mat-icon><div><b>{{ e.libelle }}</b><small>{{ e.description }}</small></div></a>
          }
        </div>
      }
      <h3 class="sec">Données</h3>
      <div class="tiles">
        @for (t of tables(); track t.table) {
          <a class="tile" [routerLink]="['/app/r', t.table]"><mat-icon>table_view</mat-icon><div><b>{{ t.label }}</b><small>{{ t.readOnly ? 'Consultation' : 'Gestion' }}</small></div></a>
        }
      </div>
    }`,
  styles: [`.sec { margin:20px 0 10px; font-size:.8rem; text-transform:uppercase; letter-spacing:.06em; color:var(--text-muted); }
    .tiles { display:grid; grid-template-columns:repeat(auto-fill, minmax(240px, 1fr)); gap:12px; }
    .tile { display:flex; gap:12px; align-items:center; padding:14px 16px; background:var(--surface); border:1px solid var(--border); border-radius:14px; text-decoration:none; color:inherit; transition:all .15s; }
    .tile:hover { border-color:var(--accent); transform:translateY(-1px); box-shadow:var(--shadow); }
    .tile mat-icon { color:var(--accent); background:var(--accent-soft); border-radius:10px; padding:8px; width:40px; height:40px; box-sizing:border-box; }
    .tile.op mat-icon { color:#fff; background:linear-gradient(135deg, var(--accent), #7c3aed); }
    .tile div { display:flex; flex-direction:column; } .tile small { color:var(--text-muted); font-size:.78rem; }`]
})
export class ModulePage {
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);
  private key = toSignal(this.route.paramMap.pipe(map(p => p.get('module') ?? '')), { initialValue: '' });
  module = computed(() => Registry.module(this.key()));
  tables = computed(() => (this.module()?.tables ?? []).map(t => Registry.get(t)!).filter(r => this.auth.can(r.permission, 'CONSULTER')));
  ecrans = computed(() => (ECRANS_MODULES[this.key()] ?? []).filter(e => !e.permissions || this.auth.hasAny(...e.permissions)));
}
