import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

/** Carte d'indicateur clé. */
@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [MatIconModule, RouterLink],
  template: `
    <a class="stat" [class.clickable]="!!link" [routerLink]="link || null" [attr.data-tone]="tone">
      <div class="stat-top">
        <span class="stat-label">{{ label }}</span>
        <span class="stat-icon"><mat-icon>{{ icon }}</mat-icon></span>
      </div>
      <div class="stat-value">{{ affiche }}@if (unit) {<small> {{ unit }}</small>}</div>
      @if (sub) { <div class="stat-sub" [class.up]="trend === 'up'" [class.down]="trend === 'down'">
        @if (trend === 'up') { <mat-icon>trending_up</mat-icon> } @if (trend === 'down') { <mat-icon>trending_down</mat-icon> } {{ sub }}</div> }
      @if (progress !== null && progress !== undefined) {
        <div class="stat-bar"><span [style.width.%]="progress > 100 ? 100 : progress"></span></div>
      }
    </a>`,
  styles: [`
    .stat { display:block; text-decoration:none; color:inherit; background:var(--surface); border:1px solid var(--border); border-radius:16px; padding:18px 18px 16px; position:relative; overflow:hidden; transition:transform .15s, box-shadow .15s; }
    .stat::before { content:''; position:absolute; inset:0 auto 0 0; width:4px; background:var(--tone); }
    .stat.clickable:hover { transform:translateY(-2px); box-shadow:var(--shadow-lg); }
    .stat-top { display:flex; justify-content:space-between; align-items:flex-start; gap:8px; }
    .stat-label { font-size:.8rem; font-weight:600; color:var(--text-muted); text-transform:uppercase; letter-spacing:.04em; }
    .stat-icon { width:38px; height:38px; border-radius:12px; display:grid; place-items:center; background:color-mix(in srgb, var(--tone) 14%, transparent); color:var(--tone); }
    .stat-value { font-size:1.6rem; font-weight:700; margin-top:6px; color:var(--text-strong); letter-spacing:-.02em; font-variant-numeric:tabular-nums; }
    .stat-value small { font-size:.8rem; font-weight:500; color:var(--text-muted); }
    .stat-sub { display:flex; align-items:center; gap:4px; font-size:.8rem; color:var(--text-muted); margin-top:4px; }
    .stat-sub mat-icon { font-size:16px; width:16px; height:16px; } .stat-sub.up { color:var(--success); } .stat-sub.down { color:var(--danger); }
    .stat-bar { height:6px; border-radius:6px; background:var(--surface-2); margin-top:10px; overflow:hidden; }
    .stat-bar span { display:block; height:100%; background:var(--tone); border-radius:6px; }
    [data-tone=blue] { --tone:#2563eb } [data-tone=green] { --tone:#059669 } [data-tone=orange] { --tone:#d97706 } [data-tone=red] { --tone:#dc2626 }
    [data-tone=violet] { --tone:#7c3aed } [data-tone=teal] { --tone:#0d9488 } [data-tone=slate] { --tone:#475569 } [data-tone=pink] { --tone:#db2777 }
  `]
})
export class StatCardComponent {
  @Input() label = '';
  @Input() value: string | number = '—';
  @Input() unit?: string;
  @Input() icon = 'insights';
  @Input() tone: 'blue' | 'green' | 'orange' | 'red' | 'violet' | 'teal' | 'slate' | 'pink' = 'blue';
  @Input() sub?: string;
  @Input() trend?: 'up' | 'down';
  @Input() progress?: number | null;
  @Input() link?: string;

  get affiche(): string {
    const v = String(this.value ?? '—');
    return /%$/.test(v) ? v.replace(/(\d)\.(\d)/g, '$1,$2') : v;
  }
}
