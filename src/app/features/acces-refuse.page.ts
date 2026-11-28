import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { EmptyStateComponent } from '../shared/components/empty-state.component';

@Component({
  selector: 'app-acces-refuse',
  standalone: true,
  imports: [RouterLink, MatButtonModule, EmptyStateComponent],
  template: `<app-empty icon="lock" title="Accès refusé" text="Vous n'avez pas la permission d'ouvrir cet écran. Contactez votre administrateur si nécessaire.">
    <a mat-flat-button color="primary" routerLink="/app/tableau-de-bord" style="margin-top:12px">Retour au tableau de bord</a></app-empty>`
})
export class AccesRefusePage {}
