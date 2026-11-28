import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-empty',
  standalone: true,
  imports: [MatIconModule],
  template: `<div class="empty"><mat-icon>{{ icon }}</mat-icon><div class="t">{{ title }}</div>@if (text) {<div class="s">{{ text }}</div>}<ng-content></ng-content></div>`,
  styles: [`.empty { display:flex; flex-direction:column; align-items:center; justify-content:center; padding:40px 16px; color:var(--text-muted); text-align:center; gap:6px; }
    .empty mat-icon { font-size:44px; width:44px; height:44px; opacity:.45; } .t { font-weight:600; color:var(--text); } .s { font-size:.85rem; max-width:420px; }`]
})
export class EmptyStateComponent {
  @Input() icon = 'inbox';
  @Input() title = 'Aucune donnée';
  @Input() text?: string;
}
