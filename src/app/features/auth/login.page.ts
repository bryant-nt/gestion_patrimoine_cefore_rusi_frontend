import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { switchMap } from 'rxjs';
import { MATERIAL } from '../../shared/material';
import { AuthService } from '../../core/auth/auth.service';
import { ContextService } from '../../core/context/context.service';
import { AuthHeroComponent } from './auth-hero.component';

/** Connexion (identifiant / mot de passe, puis code MFA si activé). */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ...MATERIAL, AuthHeroComponent],
  styleUrl: './auth-layout.scss',
  template: `
    <div class="auth">
      <app-auth-hero></app-auth-hero>
      <section class="panel">
        <form class="box" [formGroup]="form" (ngSubmit)="connecter()">
          <h2>{{ mfa() ? 'Vérification en deux étapes' : 'Connexion' }}</h2>
          <p class="sub">{{ mfa() ? 'Saisissez le code à 6 chiffres affiché dans votre application d’authentification.' : 'Accédez à votre espace de travail CEFORE-RUSI.' }}</p>
          @if (expire) { <div class="alert info"><span>Votre session a expiré. Veuillez vous reconnecter.</span></div> }
          @if (erreur()) { <div class="alert err"><span>{{ erreur() }}</span></div> }
          @if (!mfa()) {
            <mat-form-field appearance="outline"><mat-label>Identifiant ou e-mail</mat-label>
              <input matInput formControlName="identifiant" autocomplete="username" autofocus><mat-icon matPrefix>person</mat-icon></mat-form-field>
            <mat-form-field appearance="outline"><mat-label>Mot de passe</mat-label>
              <input matInput [type]="voir() ? 'text' : 'password'" formControlName="motDePasse" autocomplete="current-password"><mat-icon matPrefix>lock</mat-icon>
              <button mat-icon-button matSuffix type="button" (click)="voir.set(!voir())"><mat-icon>{{ voir() ? 'visibility_off' : 'visibility' }}</mat-icon></button></mat-form-field>
            <div class="actions"><span></span><a routerLink="/mot-de-passe-oublie">Mot de passe oublié ?</a></div>
          } @else {
            <mat-form-field appearance="outline"><mat-label>Code de vérification</mat-label>
              <input matInput formControlName="codeMfa" inputmode="numeric" maxlength="6" autocomplete="one-time-code" autofocus><mat-icon matPrefix>pin</mat-icon></mat-form-field>
            <div class="actions"><a (click)="mfa.set(false)">← Retour</a><span></span></div>
          }
          <button mat-flat-button color="primary" class="submit" [disabled]="enCours()">
            @if (enCours()) { <mat-progress-spinner diameter="20" mode="indeterminate"></mat-progress-spinner> } @else { {{ mfa() ? 'Vérifier' : 'Se connecter' }} }
          </button>
          <div class="foot">Connexion sécurisée (JWT, verrouillage après échecs répétés).</div>
        </form>
      </section>
    </div>`
})
export class LoginPage {
  private auth = inject(AuthService);
  private ctx = inject(ContextService);
  private router = inject(Router);
  expire = !!inject(ActivatedRoute).snapshot.queryParamMap.get('expire');
  readonly mfa = signal(false);
  readonly voir = signal(false);
  readonly enCours = signal(false);
  readonly erreur = signal<string | null>(null);
  form = new FormGroup({
    identifiant: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    motDePasse: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    codeMfa: new FormControl('', { nonNullable: true })
  });

  connecter(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    this.enCours.set(true);
    this.erreur.set(null);
    this.auth.login(v.identifiant.trim(), v.motDePasse, this.mfa() ? v.codeMfa : undefined).pipe(switchMap(() => this.ctx.charger())).subscribe({
      next: () => {
        this.enCours.set(false);
        this.router.navigateByUrl(this.auth.changementRequis() ? '/changer-mot-de-passe' : '/app/tableau-de-bord');
      },
      error: (e: HttpErrorResponse) => {
        this.enCours.set(false);
        const msg = e.error?.message as string | undefined;
        if (msg === 'MFA_REQUIS') {
          this.mfa.set(true);
          return;
        }
        this.erreur.set(e.status === 0 ? 'Serveur injoignable.' : msg || 'Connexion impossible.');
      }
    });
  }
}
