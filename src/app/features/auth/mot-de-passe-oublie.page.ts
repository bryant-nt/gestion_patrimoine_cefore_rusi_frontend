import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { MATERIAL } from '../../shared/material';
import { environment } from '../../../environments/environment';
import { AuthHeroComponent } from './auth-hero.component';

@Component({
  selector: 'app-mot-de-passe-oublie',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ...MATERIAL, AuthHeroComponent],
  styleUrl: './auth-layout.scss',
  template: `
    <div class="auth"><app-auth-hero></app-auth-hero>
      <section class="panel"><form class="box" (ngSubmit)="envoyer()">
        <h2>Mot de passe oublié</h2>
        <p class="sub">Indiquez l’adresse e-mail de votre compte : un lien de réinitialisation valable une heure vous sera envoyé.</p>
        @if (envoye()) { <div class="alert ok">Si un compte correspond à cette adresse, un e-mail vient d’être envoyé.</div> }
        <mat-form-field appearance="outline"><mat-label>Adresse e-mail</mat-label><input matInput type="email" [formControl]="email"><mat-icon matPrefix>mail</mat-icon></mat-form-field>
        <button mat-flat-button color="primary" class="submit" [disabled]="email.invalid || enCours()">Envoyer le lien</button>
        <div class="foot"><a routerLink="/connexion">← Retour à la connexion</a></div>
      </form></section></div>`
})
export class MotDePasseOubliePage {
  private http = inject(HttpClient);
  email = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] });
  readonly envoye = signal(false);
  readonly enCours = signal(false);

  envoyer(): void {
    this.enCours.set(true);
    this.http.post(`${environment.apiUrl}/api/v1/auth/mot-de-passe-oublie`, { email: this.email.value }).subscribe({
      next: () => { this.envoye.set(true); this.enCours.set(false); }, error: () => this.enCours.set(false)
    });
  }
}
