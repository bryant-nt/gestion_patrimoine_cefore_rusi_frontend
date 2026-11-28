import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { Registry } from '../../core/metadata/resource-registry';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ResourceTableComponent } from './resource-table.component';

/** Page liste d'une ressource : /app/r/:table */
@Component({
  selector: 'app-resource-list-page',
  standalone: true,
  imports: [PageHeaderComponent, ResourceTableComponent, EmptyStateComponent],
  template: `
    @if (meta(); as m) {
      <app-page-header [title]="m.label" [icon]="module()?.icon" [subtitle]="m.readOnly ? 'Consultation (données tracées, non modifiables)' : 'Gestion complète : création, modification, suppression, export'"
                       [crumbs]="[{ label: module()?.label ?? m.module, link: '/app/m/' + m.module }, { label: m.label }]"></app-page-header>
      <app-resource-table [table]="m.table"></app-resource-table>
    } @else {
      <app-empty icon="search_off" title="Ressource inconnue"></app-empty>
    }`
})
export class ResourceListPage {
  private route = inject(ActivatedRoute);
  private table = toSignal(this.route.paramMap.pipe(map(p => p.get('table') ?? '')), { initialValue: '' });
  meta = computed(() => Registry.get(this.table()));
  module = computed(() => Registry.module(this.meta()?.module ?? ''));
}
