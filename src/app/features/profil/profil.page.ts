import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { DialogService } from '../../core/services/dialog.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { DateFrPipe } from '../../shared/pipes/date-fr.pipe';
import { egaliteValidator, robustesse } from '../auth/password-rules';

/** Profil : informations, rôles, mot de passe, authentification à deux facteurs, sessions ouvertes. */
@Component({
  selector: 'app-profil',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, ...MATERIAL, PageHeaderComponent, DateFrPipe],
  template: `
    <app-page-header title="Mon profil et sécurité" icon="person"></app-page-header>
    <div class="grid-3">
      <div class="card id">
        <div class="av">{{ auth.initiales() }}</div>
        <h2>{{ auth.nomComplet() }}</h2><p class="muted">{{ auth.user()?.nomUtilisateur }} · {{ auth.user()?.email }}</p>
        <div class="roles">@for (r of auth.user()?.roles || []; track r) {<span class="pill">{{ r }}</span>}</div>
        <p class="muted">{{ auth.user()?.superAdmin ? 'Toutes les permissions' : (auth.user()?.permissions?.length + ' permissions') }}</p>
      </div>
      <form class="card" [formGroup]="mdp" (ngSubmit)="changer()">
        <h3 class="card-title">Changer mon mot de passe</h3>
        <mat-form-field class="w-full"><mat-label>Mot de passe actuel</mat-label><input matInput type="password" formControlName="ancien" autocomplete="current-password"></mat-form-field>
        <mat-form-field class="w-full"><mat-label>Nouveau mot de passe</mat-label><input matInput type="password" formControlName="nouveau" autocomplete="new-password">
          @if (mdp.controls.nouveau.hasError('faible')) { <mat-error>8 caractères, majuscule, minuscule, chiffre, caractère spécial</mat-error> }</mat-form-field>
        <mat-form-field class="w-full"><mat-label>Confirmation</mat-label><input matInput type="password" formControlName="confirmation" autocomplete="new-password"></mat-form-field>
        @if (mdp.hasError('different')) { <p class="neg">Les mots de passe diffèrent.</p> }
        <button mat-flat-button color="primary" [disabled]="mdp.invalid">Modifier</button>
      </form>
      <div class="card">
        <h3 class="card-title">Authentification à deux facteurs</h3>
        @if (auth.user()?.mfaActive) {
          <p><span class="pill ok">Activée</span> Un code est demandé à chaque connexion.</p>
          <mat-form-field class="w-full"><mat-label>Code actuel pour désactiver</mat-label><input matInput [(ngModel)]="code" maxlength="6"></mat-form-field>
          <button mat-stroked-button class="danger" (click)="desactiver()" [disabled]="code.length !== 6">Désactiver</button>
        } @else if (secret()) {
          <p>Ajoutez ce compte dans votre application (Google Authenticator, Microsoft Authenticator…) avec la clé :</p>
          <code class="secret">{{ secret()!.secret }}</code>
          <p class="muted small">ou via le lien : <a [href]="secret()!.uriOtpAuth">otpauth</a></p>
          <mat-form-field class="w-full"><mat-label>Code affiché par l'application</mat-label><input matInput [(ngModel)]="code" maxlength="6"></mat-form-field>
          <button mat-flat-button color="primary" (click)="activer()" [disabled]="code.length !== 6">Activer</button>
        } @else {
          <p class="muted">Renforcez la sécurité de votre compte avec un code à usage unique.</p>
          <button mat-flat-button color="primary" (click)="preparer()"><mat-icon>phonelink_lock</mat-icon> Configurer</button>
        }
      </div>
    </div>
    <div class="card" style="margin-top:16px">
      <h3 class="card-title">Mes sessions ouvertes</h3>
      <table class="etat"><thead><tr><th>Appareil</th><th>Adresse IP</th><th>Connexion</th><th>Expiration</th><th></th></tr></thead>
        <tbody>@for (s of sessions(); track s.id) {
          <tr><td>{{ s.userAgent?.slice(0, 80) }}</td><td>{{ s.adresseIp }}</td><td>{{ s.dateConnexion | dateFr: true }}</td><td>{{ s.dateExpiration | dateFr: true }}</td>
            <td class="num">@if (s.courante) {<span class="pill ok">Cette session</span>} @else {<button mat-stroked-button (click)="fermer(s)">Fermer</button>}</td></tr>
        }</tbody></table>
    </div>`,
  styles: [`.id { display:flex; flex-direction:column; align-items:center; text-align:center; gap:6px; } .id h2 { margin:6px 0 0; }
    .av { width:80px; height:80px; border-radius:50%; display:grid; place-items:center; color:#fff; font-size:1.8rem; font-weight:700; background:linear-gradient(135deg, #2563eb, #7c3aed); }
    .roles { display:flex; gap:6px; flex-wrap:wrap; justify-content:center; } .secret { display:block; padding:10px; background:var(--surface-2); border-radius:10px; font-size:1.05rem; letter-spacing:.12em; word-break:break-all; margin:8px 0; }
    .small { font-size:.8rem; }`]
})
export class ProfilPage implements OnInit {
  private api = inject(ApiService);
  private dialogs = inject(DialogService);
  auth = inject(AuthService);
  code = '';
  readonly secret = signal<{ secret: string; uriOtpAuth: string } | null>(null);
  readonly sessions = signal<any[]>([]);
  mdp = new FormGroup({
    ancien: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    nouveau: new FormControl('', { nonNullable: true, validators: [Validators.required, robustesse] }),
    confirmation: new FormControl('', { nonNullable: true, validators: [Validators.required] })
  }, { validators: egaliteValidator('nouveau', 'confirmation') });

  ngOnInit(): void {
    this.chargerSessions();
  }

  chargerSessions(): void {
    this.api.get<any[]>('/api/v1/auth/sessions').subscribe(s => this.sessions.set(Array.isArray(s) ? s : []));
  }

  changer(): void {
    const v = this.mdp.getRawValue();
    this.api.post('/api/v1/auth/changer-mot-de-passe', { ancienMotDePasse: v.ancien, nouveauMotDePasse: v.nouveau }).subscribe(() => this.mdp.reset());
  }

  preparer(): void {
    this.api.post<any>('/api/v1/auth/mfa/preparer', {}, undefined, true).subscribe(s => this.secret.set(s));
  }

  activer(): void {
    this.api.post('/api/v1/auth/mfa/activer', { code: this.code }).subscribe(() => { this.code = ''; this.secret.set(null); this.auth.rechargerProfil().subscribe(); });
  }

  desactiver(): void {
    this.api.post('/api/v1/auth/mfa/desactiver', { code: this.code }).subscribe(() => { this.code = ''; this.auth.rechargerProfil().subscribe(); });
  }

  fermer(s: any): void {
    this.dialogs.confirmer({ titre: 'Fermer la session', message: 'L’appareil concerné devra se reconnecter.', confirmer: 'Fermer' })
      .subscribe(() => this.api.delete(`/api/v1/auth/sessions/${s.id}`).subscribe(() => this.chargerSessions()));
  }
}
