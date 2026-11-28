import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

/** En-tête de page : icône, titre, sous-titre, fil d'Ariane et zone d'actions. */
@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [MatIconModule, RouterLink],
  template: `
    <div class="page-header">
      <div class="ph-left">
        @if (icon) { <div class="ph-icon"><mat-icon>{{ icon }}</mat-icon></div> }
        <div>
          @if (crumbs.length) {
            <div class="ph-crumbs">
              @for (c of crumbs; track $index) {
                @if (c.link) { <a [routerLink]="c.link">{{ c.label }}</a> } @else { <span>{{ c.label }}</span> }
                @if (!$last) { <mat-icon>chevron_right</mat-icon> }
              }
            </div>
          }
          <h1>{{ title }}</h1>
          @if (subtitle) { <p>{{ subtitle }}</p> }
        </div>
      </div>
      <div class="ph-actions"><ng-content></ng-content></div>
    </div>`,
  styles: [`
    .page-header { display:flex; align-items:flex-end; justify-content:space-between; gap:16px; flex-wrap:wrap; margin-bottom:20px; }
    .ph-left { display:flex; gap:14px; align-items:center; min-width:0; }
    .ph-icon { width:48px; height:48px; border-radius:14px; display:grid; place-items:center; background:var(--accent-soft); color:var(--accent); flex-shrink:0; }
    h1 { margin:0; font-size:1.45rem; font-weight:700; letter-spacing:-.01em; color:var(--text-strong); }
    p { margin:2px 0 0; color:var(--text-muted); font-size:.9rem; }
    .ph-crumbs { display:flex; align-items:center; gap:2px; font-size:.78rem; color:var(--text-muted); margin-bottom:2px; flex-wrap:wrap; }
    .ph-crumbs a { color:var(--accent); text-decoration:none; } .ph-crumbs mat-icon { font-size:16px; width:16px; height:16px; }
    .ph-actions { display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
  `]
})
export class PageHeaderComponent {
  @Input() title = '';
  @Input() subtitle?: string;
  @Input() icon?: string;
  @Input() crumbs: { label: string; link?: string }[] = [];
}
