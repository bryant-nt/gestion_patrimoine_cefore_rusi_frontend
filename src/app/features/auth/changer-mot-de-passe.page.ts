import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { AuthHeroComponent } from './auth-hero.component';
import { robustesse, egaliteValidator } from './password-rules';

/** Changement de mot de passe (obligatoire à la première connexion). */
@Component({
  selector: 'app-changer-mot-de-passe',
  standalone: true,
  imports: [ReactiveFormsModule, ...MATERIAL, AuthHeroComponent],
  styleUrl: './auth-layout.scss',
  template: `
    <div class="auth"><app-auth-hero></app-auth-hero>
      <section class="panel"><form class="box" [formGroup]="form" (ngSubmit)="valider()">
        <h2>Changez votre mot de passe</h2>
        <p class="sub">Pour votre sécurité, définissez un mot de passe personnel avant de continuer.</p>
        <mat-form-field appearance="outline"><mat-label>Mot de passe actuel</mat-label><input matInput type="password" formControlName="ancien" autocomplete="current-password"></mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Nouveau mot de passe</mat-label><input matInput type="password" formControlName="mdp" autocomplete="new-password">
          <mat-hint>8 caractères min., majuscule, minuscule, chiffre, caractère spécial</mat-hint>
          @if (form.controls.mdp.hasError('faible')) { <mat-error>Mot de passe trop faible</mat-error> }</mat-form-field>
        <mat-form-field appearance="outline"><mat-label>Confirmation</mat-label><input matInput type="password" formControlName="confirmation" autocomplete="new-password"></mat-form-field>
        @if (form.hasError('different')) { <div class="alert err">Les deux mots de passe sont différents.</div> }
        <button mat-flat-button color="primary" class="submit" [disabled]="form.invalid || enCours()">Enregistrer et continuer</button>
        <div class="foot"><a (click)="auth.logout()" style="cursor:pointer">Se déconnecter</a></div>
      </form></section></div>`
})
export class ChangerMotDePassePage {
  private api = inject(ApiService);
  private router = inject(Router);
  auth = inject(AuthService);
  readonly enCours = signal(false);
  form = new FormGroup({
    ancien: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    mdp: new FormControl('', { nonNullable: true, validators: [Validators.required, robustesse] }),
    confirmation: new FormControl('', { nonNullable: true, validators: [Validators.required] })
  }, { validators: egaliteValidator('mdp', 'confirmation') });

  valider(): void {
    this.enCours.set(true);
    const v = this.form.getRawValue();
    this.api.post('/api/v1/auth/changer-mot-de-passe', { ancienMotDePasse: v.ancien, nouveauMotDePasse: v.mdp }).subscribe({
      next: () => { this.auth.changementRequis.set(false); this.router.navigateByUrl('/app/tableau-de-bord'); },
      error: () => this.enCours.set(false)
    });
  }
}
