import { Component, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { MATERIAL } from '../../shared/material';
import { ApiService, Params } from '../../core/api/api.service';
import { ContextService } from '../../core/context/context.service';
import { NotifyService } from '../../core/services/notify.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { FkSelectComponent } from '../../shared/components/fk-select.component';
import { isoDate } from '../../shared/pipes/date-fr.pipe';
import { DonneesCanevas, remplirCanevas } from './canevas-excel';

interface Canevas { code: string; module: string; intitule: string; permission: string; filtres: string[]; }

/**
 * Canevas CEFORE-RUSI : chaque rapport sort dans le modèle Excel remis par CEFORE-RUSI
 * (mêmes titres, colonnes, couleurs, totaux et signatures), rempli avec les données de l'ERP.
 */
@Component({
  selector: 'app-canevas',
  standalone: true,
  imports: [ReactiveFormsModule, ...MATERIAL, PageHeaderComponent, FkSelectComponent],
  template: `
    <app-page-header title="Canevas CEFORE-RUSI" subtitle="Rapports aux formats remis par CEFORE-RUSI — Excel prêt à imprimer et à signer"
      icon="description" [crumbs]="[{ label: 'Rapports' }, { label: 'Canevas' }]"></app-page-header>

    <div class="grille">
      <div class="card liste">
        @for (m of modules(); track m) {
          <div class="module">{{ m }}</div>
          @for (c of parModule(m); track c.code) {
            <button class="item" [class.actif]="choisi()?.code === c.code" (click)="choisi.set(c)">
              <b>{{ c.code }}</b><span>{{ c.intitule }}</span>
            </button>
          }
        }
      </div>

      <div class="card">
        @if (choisi(); as c) {
          <h3 style="margin-top:0">{{ c.code }} — {{ c.intitule }}</h3>
          <p class="muted">{{ aide(c) }}</p>
          <form [formGroup]="f" class="filtres">
            @if (c.filtres.includes('periode')) {
              <mat-form-field subscriptSizing="dynamic"><mat-label>Du</mat-label><input matInput [matDatepicker]="d1" formControlName="du"><mat-datepicker-toggle matIconSuffix [for]="d1"></mat-datepicker-toggle><mat-datepicker #d1></mat-datepicker></mat-form-field>
              <mat-form-field subscriptSizing="dynamic"><mat-label>Au</mat-label><input matInput [matDatepicker]="d2" formControlName="au"><mat-datepicker-toggle matIconSuffix [for]="d2"></mat-datepicker-toggle><mat-datepicker #d2></mat-datepicker></mat-form-field>
            }
            @if (c.filtres.includes('arrete')) {
              <mat-form-field subscriptSizing="dynamic"><mat-label>Arrêté au</mat-label><input matInput [matDatepicker]="d3" formControlName="au"><mat-datepicker-toggle matIconSuffix [for]="d3"></mat-datepicker-toggle><mat-datepicker #d3></mat-datepicker></mat-form-field>
            }
            @if (c.filtres.includes('jour')) {
              <mat-form-field subscriptSizing="dynamic"><mat-label>Date du rapport (vide = aujourd'hui)</mat-label><input matInput [matDatepicker]="d5" formControlName="au"><mat-datepicker-toggle matIconSuffix [for]="d5"></mat-datepicker-toggle><mat-datepicker #d5></mat-datepicker></mat-form-field>
            }
            @if (c.filtres.includes('journal')) { <app-fk-select formControlName="journalId" table="journaux_comptables" label="Journal (vide = tous)" [dense]="true"></app-fk-select> }
            @if (c.filtres.includes('comptes')) {
              <mat-form-field subscriptSizing="dynamic"><mat-label>Du compte</mat-label><input matInput formControlName="compteDebut"></mat-form-field>
              <mat-form-field subscriptSizing="dynamic"><mat-label>Au compte</mat-label><input matInput formControlName="compteFin"></mat-form-field>
            }
            @if (c.filtres.includes('tiers')) { <app-fk-select formControlName="tiersId" table="tiers" label="Tiers (n° ou nom)" [dense]="true"></app-fk-select> }
            @if (c.filtres.includes('caisse')) { <app-fk-select formControlName="caisseId" table="caisses" label="Caisse" [dense]="true"></app-fk-select> }
            @if (c.filtres.includes('banque')) { <app-fk-select formControlName="compteBancaireId" table="comptes_bancaires" label="Compte bancaire" [dense]="true"></app-fk-select> }
            @if (c.filtres.includes('piece')) { <app-fk-select formControlName="pieceId" table="pieces_comptables" label="Pièce comptable" [dense]="true"></app-fk-select> }
            @if (c.filtres.includes('mois')) {
              <mat-form-field subscriptSizing="dynamic"><mat-label>Mois (un jour du mois)</mat-label><input matInput [matDatepicker]="d4" formControlName="du"><mat-datepicker-toggle matIconSuffix [for]="d4"></mat-datepicker-toggle><mat-datepicker #d4></mat-datepicker></mat-form-field>
            }
            @if (c.filtres.includes('immobilisation')) { <app-fk-select formControlName="immobilisationId" table="immobilisations" label="Bien (immobilisation)" [dense]="true"></app-fk-select> }
            @if (c.filtres.includes('article')) { <app-fk-select formControlName="articleId" table="articles" label="Article" [dense]="true"></app-fk-select> }
            @if (c.filtres.includes('periodePaie')) { <app-fk-select formControlName="periodePaieId" table="periodes_paie" label="Période de paie (vide = dernière)" [dense]="true"></app-fk-select> }
            @if (c.filtres.includes('ordreProduction')) { <app-fk-select formControlName="ordreProductionId" table="ordres_production" label="Ordre de fabrication (vide = dernier)" [dense]="true"></app-fk-select> }
            @if (c.filtres.includes('facture')) { <app-fk-select formControlName="factureId" table="factures_clients" label="Facture" [dense]="true"></app-fk-select> }
            @if (c.filtres.includes('bailleur')) { <app-fk-select formControlName="bailleurId" table="tiers" label="Bailleur (vide = tous)" [dense]="true"></app-fk-select> }
          </form>
          <button mat-flat-button color="primary" [disabled]="encours()" (click)="exporter(c)">
            <mat-icon>download</mat-icon> {{ encours() ? 'Préparation…' : 'Télécharger le canevas Excel' }}
          </button>
        } @else {
          <p class="muted">Choisissez un canevas dans la liste.</p>
        }
      </div>
    </div>
  `,
  styles: [`.grille { display:grid; grid-template-columns: minmax(260px, 360px) 1fr; gap:16px; align-items:start; }
    .liste { max-height: calc(100vh - 220px); overflow:auto; padding:8px; }
    .module { font-size:.75rem; text-transform:uppercase; letter-spacing:.05em; color:var(--text-muted); margin:12px 8px 4px; }
    .item { display:flex; gap:10px; width:100%; text-align:left; padding:8px 10px; border:0; border-radius:8px; background:transparent; color:inherit; cursor:pointer; font:inherit; }
    .item:hover { background: var(--surface-2, rgba(127,127,127,.12)); } .item.actif { background: var(--accent-soft, rgba(99,102,241,.18)); }
    .item b { min-width:58px; } .filtres { display:flex; flex-wrap:wrap; gap:12px; margin:12px 0 18px; }
    .filtres mat-form-field, .filtres app-fk-select { width:220px; display:block; }
    @media (max-width: 900px) { .grille { grid-template-columns: 1fr; } }`]
})
export class CanevasPage {
  private api = inject(ApiService);
  private http = inject(HttpClient);
  private ctx = inject(ContextService);
  private notify = inject(NotifyService);
  private route = inject(ActivatedRoute);
  readonly catalogue = signal<Canevas[]>([]);
  readonly choisi = signal<Canevas | null>(null);
  readonly encours = signal(false);
  readonly modules = computed(() => [...new Set(this.catalogue().map(c => c.module))]);
  private modele: ArrayBuffer | null = null;

  f = new FormGroup({
    du: new FormControl<Date | null>(null), au: new FormControl<Date | null>(null),
    journalId: new FormControl<number | null>(null), compteDebut: new FormControl(''), compteFin: new FormControl(''),
    tiersId: new FormControl<number | null>(null), caisseId: new FormControl<number | null>(null),
    compteBancaireId: new FormControl<number | null>(null), pieceId: new FormControl<number | null>(null),
    immobilisationId: new FormControl<number | null>(null), articleId: new FormControl<number | null>(null),
    periodePaieId: new FormControl<number | null>(null), ordreProductionId: new FormControl<number | null>(null),
    bailleurId: new FormControl<number | null>(null), factureId: new FormControl<number | null>(null)
  });

  private tous: Canevas[] = [];

  constructor() {
    this.api.get<Canevas[]>('/api/v1/rapports/canevas').subscribe(l => {
      this.tous = l;
      this.filtrer();
    });
    // menu d'un module : seulement les canevas de ce module (?prefixes=TRE ou BUD,REP…)
    this.route.queryParamMap.subscribe(() => this.filtrer());
  }

  private filtrer(): void {
    const q = this.route.snapshot.queryParamMap;
    const prefixes = (q.get('prefixes') ?? '').split(',').map(x => x.trim()).filter(x => !!x);
    const module = q.get('module');
    const l = this.tous.filter(c => (prefixes.length === 0 || prefixes.some(p => c.code.startsWith(p + '-'))) && (!module || c.module === module));
    this.catalogue.set(l);
    if (!this.choisi() || !l.some(c => c.code === this.choisi()!.code)) {
      this.choisi.set(l[0] ?? null);
    }
  }

  aide(c: Canevas): string {
    let t = c.module + ' · exercice courant';
    if (c.filtres.includes('periode')) { t += " — sans dates : tout l'exercice"; }
    if (c.filtres.includes('mois') && c.module === 'Cantine') { t += ' — sans date : mois en cours'; }
    if (c.filtres.includes('jour')) { t += " — sans date : aujourd'hui"; }
    if (c.code === 'ADM-06' || c.code === 'PRS-03') { t += ' — fiche à remplir à la main (aucune donnée dans le logiciel)'; }
    return t;
  }

  parModule(m: string): Canevas[] {
    return this.catalogue().filter(c => c.module === m);
  }

  async exporter(c: Canevas): Promise<void> {
    this.encours.set(true);
    try {
      const v = this.f.getRawValue();
      const p: Params = {
        exerciceId: this.ctx.exerciceComptableId(), du: isoDate(v.du), au: isoDate(v.au), journalId: v.journalId,
        compteDebut: v.compteDebut || null, compteFin: v.compteFin || null, tiersId: v.tiersId, caisseId: v.caisseId,
        compteBancaireId: v.compteBancaireId, pieceId: v.pieceId, immobilisationId: v.immobilisationId, articleId: v.articleId,
        periodePaieId: v.periodePaieId, ordreProductionId: v.ordreProductionId, bailleurId: v.bailleurId,
        factureId: v.factureId
      };
      const [donnees, modele, ExcelJS] = await Promise.all([
        firstValueFrom(this.api.get<DonneesCanevas>(`/api/v1/rapports/canevas/${c.code}`, p)),
        this.chargerModele(),
        import('exceljs').then((m: any) => m.default ?? m)
      ]);
      const buf = await remplirCanevas(ExcelJS, modele, donnees);
      const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${c.code}_${(donnees.entete?.date ?? '').split('/').reverse().join('-')}.xlsx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      this.notify.success(`${c.code} téléchargé (${donnees.lignes.length} ligne(s)).`);
    } catch (e: any) {
      if (!e?.status) { this.notify.error(e?.message ?? 'Export impossible.'); }
    } finally {
      this.encours.set(false);
    }
  }

  private async chargerModele(): Promise<ArrayBuffer> {
    if (!this.modele) {
      this.modele = await firstValueFrom(this.http.get('canevas/canevas-cefore-rusi.xlsx', { responseType: 'arraybuffer' }));
    }
    return this.modele;
  }
}
