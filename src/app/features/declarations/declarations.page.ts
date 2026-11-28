import { Component, OnInit, inject, signal } from '@angular/core';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { DialogService } from '../../core/services/dialog.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { AutoTableComponent } from '../../shared/components/auto-table.component';
import { Router } from '@angular/router';

/** Déclarations sociales (INSS) et fiscales (IPR, TVA, retenues) : calendrier et génération automatique. */
@Component({
  selector: 'app-declarations',
  standalone: true,
  imports: [...MATERIAL, PageHeaderComponent, AutoTableComponent],
  template: `
    <app-page-header title="Déclarations" icon="gavel" subtitle="Génération à partir de la paie et de la comptabilité, suivi des échéances"
                     [crumbs]="[{ label: 'Déclarations', link: '/app/m/declaration' }, { label: 'Calendrier' }]">
      @if (auth.has('DECLARATIONS_SOCIALES_GENERER')) { <button mat-stroked-button (click)="sociale()"><mat-icon>health_and_safety</mat-icon> Générer la déclaration INSS</button> }
      @if (auth.has('DECLARATIONS_FISCALES_GENERER')) { <button mat-flat-button color="primary" (click)="fiscale()"><mat-icon>receipt</mat-icon> Générer une déclaration fiscale</button> }
    </app-page-header>
    <div class="grid-2">
      <div class="card"><h3 class="card-title">Déclarations fiscales</h3>
        <app-auto-table [rows]="c()?.fiscales || []" [colonnes]="['numero_declaration', 'type_declaration', 'date_echeance', 'montant_total', 'statut']" [cliquable]="true" (ligne)="ouvrir('declarations_fiscales', $event)"></app-auto-table></div>
      <div class="card"><h3 class="card-title">Déclarations sociales</h3>
        <app-auto-table [rows]="c()?.sociales || []" [colonnes]="['numero_declaration', 'type_declaration', 'date_echeance', 'montant_total', 'statut']" [cliquable]="true" (ligne)="ouvrir('declarations_sociales', $event)"></app-auto-table></div>
    </div>`
})
export class DeclarationsPage implements OnInit {
  private api = inject(ApiService);
  private dialogs = inject(DialogService);
  private router = inject(Router);
  auth = inject(AuthService);
  readonly c = signal<any>(null);

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.api.get<any>('/api/v1/declaration/operations/calendrier').subscribe(c => this.c.set(c));
  }

  sociale(): void {
    this.dialogs.formulaire<any>({ titre: 'Déclaration sociale (INSS)', icone: 'health_and_safety', valider: 'Générer',
      description: 'Calculée à partir des bulletins validés de la période.',
      champs: [{ name: 'periodePaieId', label: 'Période de paie', type: 'fk', fk: 'periodes_paie', required: true }, { name: 'organismeId', label: 'Organisme', type: 'fk', fk: 'organismes_declaratifs' }] })
      .subscribe(v => this.api.post('/api/v1/declaration/operations/sociales/generer', {}, v).subscribe(() => this.charger()));
  }

  fiscale(): void {
    this.dialogs.formulaire<any>({ titre: 'Déclaration fiscale', icone: 'receipt', valider: 'Générer', champs: [
      { name: 'type', label: 'Impôt', type: 'enum', required: true, options: [{ value: 'IPR', label: 'IPR — impôt sur les rémunérations' }, { value: 'TVA', label: 'TVA' }] },
      { name: 'periodePaieId', label: 'Période de paie (IPR)', type: 'fk', fk: 'periodes_paie' },
      { name: 'debut', label: 'Début de période (TVA)', type: 'date' }, { name: 'fin', label: 'Fin de période', type: 'date' }] })
      .subscribe(v => this.api.post('/api/v1/declaration/operations/fiscales/generer', {}, v).subscribe(() => this.charger()));
  }

  ouvrir(table: string, r: any): void {
    this.router.navigate(['/app/r', table, r.id]);
  }
}
