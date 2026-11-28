import { Component, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { FkSelectComponent } from '../../shared/components/fk-select.component';
import { ResourceTableComponent } from '../crud/resource-table.component';

/** Gestion électronique des documents : dépôt (empreinte SHA-256), classement, versions, téléchargement, signature. */
@Component({
  selector: 'app-ged',
  standalone: true,
  imports: [FormsModule, ...MATERIAL, PageHeaderComponent, FkSelectComponent, ResourceTableComponent],
  template: `
    <app-page-header title="Documents" icon="folder_open" subtitle="Dépôt sécurisé, versions et signature électronique"
                     [crumbs]="[{ label: 'GED', link: '/app/m/ged' }, { label: 'Documents' }]"></app-page-header>
    @if (auth.has('DOCUMENTS_CREER')) {
      <div class="card depot">
        <mat-form-field subscriptSizing="dynamic"><mat-label>Titre</mat-label><input matInput [(ngModel)]="titre"></mat-form-field>
        <app-fk-select [(ngModel)]="categorie" table="categories_documents" label="Catégorie" [dense]="true" style="width:240px; display:block"></app-fk-select>
        <mat-form-field subscriptSizing="dynamic" class="desc"><mat-label>Description</mat-label><input matInput [(ngModel)]="description"></mat-form-field>
        <label class="drop" (dragover)="$event.preventDefault()" (drop)="deposer($event)"><mat-icon>cloud_upload</mat-icon> Glisser un fichier ici ou cliquer (20 Mo max)
          <input type="file" hidden (change)="choisir($event)"></label>
      </div>
    }
    @if (envoi()) { <mat-progress-bar mode="indeterminate"></mat-progress-bar> }
    <app-resource-table #t table="documents"></app-resource-table>`,
  styles: [`.depot { display:flex; gap:12px; align-items:center; flex-wrap:wrap; margin-bottom:16px; } .desc { flex:1; min-width:200px; }
    .drop { display:flex; gap:8px; align-items:center; padding:14px 18px; border:2px dashed var(--accent); border-radius:12px; cursor:pointer; color:var(--accent); font-weight:600; background:var(--accent-soft); }`]
})
export class GedPage {
  private api = inject(ApiService);
  auth = inject(AuthService);
  @ViewChild('t') t?: ResourceTableComponent;
  titre = '';
  description = '';
  categorie: number | null = null;
  readonly envoi = signal(false);

  choisir(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    if (input.files?.[0]) { this.envoyer(input.files[0]); }
    input.value = '';
  }

  deposer(ev: DragEvent): void {
    ev.preventDefault();
    const f = ev.dataTransfer?.files?.[0];
    if (f) { this.envoyer(f); }
  }

  envoyer(f: File): void {
    const fd = new FormData();
    fd.append('fichier', f);
    fd.append('titre', this.titre || f.name);
    if (this.description) { fd.append('description', this.description); }
    if (this.categorie) { fd.append('categorieId', String(this.categorie)); }
    this.envoi.set(true);
    this.api.upload('/api/v1/ged/operations/documents', fd).subscribe({
      next: () => { this.envoi.set(false); this.titre = ''; this.description = ''; this.t?.charger(); }, error: () => this.envoi.set(false)
    });
  }
}
