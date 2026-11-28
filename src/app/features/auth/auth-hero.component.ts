import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-auth-hero',
  standalone: true,
  imports: [MatIconModule],
  styleUrl: './auth-layout.scss',
  host: { style: 'display:contents' },
  template: `
    <section class="hero">
      <div class="hero-brand"><div class="hero-logo">CR</div><div><b>CEFORE-RUSI</b><br><small></small></div></div>
      <div>
        <h1>Un ERP unique pour piloter<br>finances, budget et ressources.</h1>
        <p>Comptabilité générale et analytique, chaîne de la dépense, trésorerie, achats, stocks, patrimoine, ressources humaines, paie, projets et bailleurs — dans un seul outil sécurisé et traçable.</p>
        <div class="hero-feats">
          <div class="feat"><mat-icon>account_balance</mat-icon> Comptabilité type Sage</div>
          <div class="feat"><mat-icon>savings</mat-icon> Budget & PTBA</div>
          <div class="feat"><mat-icon>payments</mat-icon> Trésorerie & rapprochement</div>
          <div class="feat"><mat-icon>badge</mat-icon> RH & paie Burundi</div>
          <div class="feat"><mat-icon>verified_user</mat-icon> Permissions & audit</div>
          <div class="feat"><mat-icon>insights</mat-icon> Tableaux de bord</div>
        </div>
      </div>
      <small>© CEFORE-RUSI — accès réservé aux utilisateurs habilités. Toute connexion est journalisée.</small>
    </section>`
})
export class AuthHeroComponent {}
