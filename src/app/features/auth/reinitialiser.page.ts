import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { MATERIAL } from '../../shared/material';
import { environment } from '../../../environments/environment';
import { AuthHeroComponent } from './auth-hero.component';
import { NotifyService } from '../../core/services/notify.service';
import { robustesse, egaliteValidator } from './password-rules';

@Component({
  selector: 'app-reinitialiser',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ...MATERIAL, AuthHeroComponent],
  styleUrl: './auth-layout.scss',
  template: `
    <div class="auth"><app-auth-hero></app-auth-hero>
      <section class="panel"><form class="box" [formGroup]="form" (ngSubmit)="valider()">
        <h2>Nouveau mot de passe</h2>
        <p class="sub">Au moins 8 caractères avec majuscule, minuscule, chiffre et caractère spécial.</p>
        @if (!jeton) { <div class="alert err">Lien incomplet : utilisez le lien reçu par e-mail.</div> }
        <mat-form-field appearance="outline"><mat-label>Nouveau mot de passe</mat-label><input matInput type="password" formControlName="mdp" autocomplete="new-password">
          @if (form.controls.mdp.hasError('faible')) { <mat-error>Mot de passe trop faible</mat-error> }</mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Confirmation</mat-label><input matInput type="password" formControlName="confirmation" autocomplete="new-password"></mat-form-field>
        @if (form.hasError('different')) { <div class="alert err">Les deux mots de passe sont différents.</div> }
        <button mat-flat-button color="primary" class="submit" [disabled]="form.invalid || !jeton || enCours()">Enregistrer</button>
        <div class="foot"><a routerLink="/connexion">← Retour à la connexion</a></div>
      </form></section></div>`
})
export class ReinitialiserPage {
  private http = inject(HttpClient);
  private router = inject(Router);
  private notify = inject(NotifyService);
  jeton = inject(ActivatedRoute).snapshot.queryParamMap.get('jeton');
  readonly enCours = signal(false);
  form = new FormGroup({
    mdp: new FormControl('', { nonNullable: true, validators: [Validators.required, robustesse] }),
    confirmation: new FormControl('', { nonNullable: true, validators: [Validators.required] })
  }, { validators: egaliteValidator('mdp', 'confirmation') });

  valider(): void {
    this.enCours.set(true);
    this.http.post(`${environment.apiUrl}/api/v1/auth/reinitialiser-mot-de-passe`, { jeton: this.jeton, nouveauMotDePasse: this.form.value.mdp }).subscribe({
      next: () => { this.notify.success('Mot de passe modifié : vous pouvez vous connecter.'); this.router.navigate(['/connexion']); },
      error: () => this.enCours.set(false)
    });
  }
}
