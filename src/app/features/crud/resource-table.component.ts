import { Component, DestroyRef, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { Sort } from '@angular/material/sort';
import { debounceTime, distinctUntilChanged, forkJoin, of } from 'rxjs';
import { MATERIAL } from '../../shared/material';
import { ApiService, Params } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { ContextService } from '../../core/context/context.service';
import { OptionsService } from '../../core/services/options.service';
import { DialogService } from '../../core/services/dialog.service';
import { RowActionService } from '../../core/services/row-action.service';
import { Registry } from '../../core/metadata/resource-registry';
import { FieldMeta, Page, ResourceMeta } from '../../core/metadata/resource.model';
import { ECRANS_CREATION, RowAction } from '../../core/metadata/row-actions';
import { StatusChipComponent } from '../../shared/components/status-chip.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { FkSelectComponent } from '../../shared/components/fk-select.component';
import { formatValeur } from '../../shared/components/value';
import { isoDate } from '../../shared/pipes/date-fr.pipe';
import { ResourceFormDialogComponent } from './resource-form-dialog.component';
import { CanevasExportService } from '../rapports/canevas-export.service';

const VERROUILLES = ['COMPTABILISEE', 'EXTOURNEE', 'ARCHIVEE', 'VALIDE', 'VALIDEE', 'APPROUVE', 'APPROUVEE', 'PAYE', 'PAYEE', 'EXECUTE', 'EXECUTEE',
  'CONFIRME', 'CONFIRMEE', 'CLOTURE', 'CLOTUREE', 'SIGNE', 'SIGNEE', 'COMPTABILISE', 'RAPPROCHE', 'TERMINE', 'TERMINEE', 'SOLDE', 'SOLDEE', 'DECLARE',
  'DECLAREE', 'DEPOSEE', 'RECEPTIONNEE', 'FERMEE'];

/** Liste générique d'une ressource : recherche, filtres, tri, pagination, export, corbeille, création, modification, suppression et actions métier. */
@Component({
  selector: 'app-resource-table',
  standalone: true,
  imports: [ReactiveFormsModule, ...MATERIAL, StatusChipComponent, EmptyStateComponent, FkSelectComponent],
  templateUrl: './resource-table.component.html',
  styleUrl: './resource-table.component.scss'
})
export class ResourceTableComponent implements OnInit, OnChanges {
  @Input({ required: true }) table!: string;
  /** Filtres imposés (ex. lignes d'un document parent). */
  @Input() fixe: Record<string, unknown> = {};
  @Input() embarque = false;
  @Input() taille = 20;
  @Output() charge = new EventEmitter<Page<Record<string, any>>>();

  private api = inject(ApiService);
  auth = inject(AuthService);
  private ctx = inject(ContextService);
  private options = inject(OptionsService);
  private dialogs = inject(DialogService);
  private dialog = inject(MatDialog);
  private actions = inject(RowActionService);
  private router = inject(Router);
  private destroy = inject(DestroyRef);
  private canevas = inject(CanevasExportService);

  meta!: ResourceMeta;
  colonnes: FieldMeta[] = [];
  champsFiltres: FieldMeta[] = [];
  readonly lignes = signal<Record<string, any>[]>([]);
  readonly total = signal(0);
  readonly chargement = signal(false);
  readonly corbeille = signal(false);
  readonly tousExercices = signal(false);
  readonly filtresOuverts = signal(false);
  readonly libellesFk = signal(0);
  page = 0;
  tri = '';
  recherche = new FormControl('');
  filtres = new FormGroup<Record<string, FormControl>>({});
  readonly nbFiltres = signal(0);

  peutCreer(): boolean { return !!this.meta && !this.meta.readOnly && this.auth.can(this.meta.permission, 'CREER'); }
  canevasCode(): string | null { return this.table ? this.canevas.pour(this.table) : null; }
  peutExporter(): boolean { return !!this.meta && this.auth.can(this.meta.permission, 'EXPORTER'); }
  peutSupprimer(): boolean { return !!this.meta && !this.meta.readOnly && this.auth.can(this.meta.permission, 'SUPPRIMER'); }

  constructor() {
    let premier = true;
    effect(() => {
      this.ctx.version();
      this.ctx.entiteId();
      untracked(() => {
        if (premier) { premier = false; return; }
        if (this.meta) { this.page = 0; this.charger(); }
      });
    });
  }

  get colonnesAffichees(): string[] {
    return [...this.colonnes.map(c => c.name), 'actions'];
  }

  ngOnInit(): void {
    this.recherche.valueChanges.pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(this.destroy)).subscribe(() => {
      this.page = 0;
      this.charger();
    });
  }

  ngOnChanges(ch: SimpleChanges): void {
    if (ch['table'] || ch['fixe']) {
      this.initialiser();
    }
  }

  private initialiser(): void {
    const m = Registry.get(this.table);
    if (!m) { return; }
    this.meta = m;
    const fixes = Object.entries(this.fixe ?? {}).filter(([, v]) => !(typeof v === 'string' && v.includes(','))).map(([k]) => k);
    this.colonnes = m.columns.map(n => m.fields.find(f => f.name === n)).filter((f): f is FieldMeta => !!f && !fixes.includes(f.name));
    if (this.colonnes.length === 0) { this.colonnes = m.fields.slice(0, 6); }
    this.champsFiltres = m.fields.filter(f => !fixes.includes(f.name) && !f.sensitive && f.name !== 'entiteId'
      && (f.type === 'enum' || f.type === 'fk' || f.type === 'bool' || f.type === 'date' || f.name === 'statut')).slice(0, 10);
    const g: Record<string, FormControl> = {};
    for (const f of this.champsFiltres) {
      if (f.type === 'date') {
        g[f.name + 'From'] = new FormControl(null);
        g[f.name + 'To'] = new FormControl(null);
      } else {
        g[f.name] = new FormControl(null);
      }
    }
    this.filtres = new FormGroup(g);
    this.page = 0;
    this.tri = '';
    this.corbeille.set(false);
    this.charger();
  }

  appliquerFiltres(): void {
    this.page = 0;
    this.charger();
  }

  reinitialiserFiltres(): void {
    this.filtres.reset();
    this.recherche.setValue('', { emitEvent: false });
    this.appliquerFiltres();
  }

  parametres(): Params {
    const p: Params = { page: this.page, size: this.taille, sort: this.tri || null, q: this.recherche.value || null };
    let n = 0;
    for (const [k, v] of Object.entries(this.filtres.getRawValue())) {
      if (v === null || v === undefined || v === '') { continue; }
      n++;
      p[k] = v instanceof Date ? isoDate(v) : (v as any);
    }
    this.nbFiltres.set(n);
    for (const [k, v] of Object.entries(this.fixe ?? {})) { p[k] = v as any; }
    if (this.corbeille()) { p['corbeille'] = true; }
    if (this.tousExercices()) { p['tousExercices'] = true; }
    return p;
  }

  charger(): void {
    if (!this.meta || !this.auth.can(this.meta.permission, 'CONSULTER')) { return; }
    this.chargement.set(true);
    this.api.page<Record<string, any>>(this.meta.path, this.parametres()).subscribe({
      next: p => {
        this.lignes.set(p.content ?? []);
        this.total.set(p.totalElements ?? 0);
        this.chargement.set(false);
        this.charge.emit(p);
        this.resoudreFk(p.content ?? []);
      },
      error: () => this.chargement.set(false)
    });
  }

  private resoudreFk(rows: Record<string, any>[]): void {
    const fks = this.colonnes.filter(c => c.type === 'fk' && c.fk);
    if (!fks.length || !rows.length) { return; }
    forkJoin(fks.map(f => this.options.resoudre(f.fk!, rows.map(r => r[f.name])))).subscribe({
      next: () => this.libellesFk.update(x => x + 1), error: () => void 0
    });
  }

  cellule(r: Record<string, any>, f: FieldMeta): string {
    const v = r[f.name];
    if (f.type === 'fk') {
      this.libellesFk();
      return v === null || v === undefined ? '' : this.options.texte(f.fk!, v);
    }
    return formatValeur(v, f);
  }

  trier(s: Sort): void {
    this.tri = s.direction ? `${s.active},${s.direction}` : '';
    this.page = 0;
    this.charger();
  }

  paginer(e: PageEvent): void {
    this.page = e.pageIndex;
    this.taille = e.pageSize;
    this.charger();
  }

  basculerCorbeille(): void {
    this.corbeille.update(v => !v);
    this.page = 0;
    this.charger();
  }

  basculerExercices(): void {
    this.tousExercices.update(v => !v);
    this.page = 0;
    this.charger();
  }

  ouvrir(r: Record<string, any>): void {
    if (this.corbeille()) { return; }
    // Un clic sur un journal ouvre directement une nouvelle pièce dans ce journal (comme dans Sage).
    if (this.table === 'journaux_comptables' && this.auth.has('PIECES_COMPTABLES_CREER')) {
      this.router.navigate(['/app/comptabilite/saisie/nouvelle'], { queryParams: { journal: r['id'] } });
      return;
    }
    // Une ligne d'écriture s'ouvre dans sa pièce, dans l'écran de saisie.
    if (this.table === 'pieces_comptables_lignes' && r['pieceComptableId']) {
      this.router.navigate(['/app/comptabilite/saisie', r['pieceComptableId']]);
      return;
    }
    this.router.navigate(['/app/r', this.table, r['id']]);
  }

  verrouille(r: Record<string, any>): boolean {
    return this.meta.hasStatut && VERROUILLES.includes(r['statut']);
  }

  peutModifier(r: Record<string, any>): boolean {
    return !this.meta.readOnly && !this.corbeille() && this.auth.can(this.meta.permission, 'MODIFIER') && !this.verrouille(r);
  }

  actionsLigne(r: Record<string, any>): RowAction[] {
    return this.corbeille() ? [] : this.actions.pour(this.table, r);
  }

  nouveau(): void {
    const ecran = ECRANS_CREATION[this.table];
    if (ecran && !this.embarque) {
      this.router.navigateByUrl(ecran);
      return;
    }
    this.dialog.open(ResourceFormDialogComponent, { data: { table: this.table, fixe: this.fixe }, width: '860px', maxWidth: '96vw', autoFocus: false })
      .afterClosed().subscribe(ok => { if (ok) { this.options.invalider(this.table); this.charger(); } });
  }

  modifier(r: Record<string, any>): void {
    if (this.table === 'pieces_comptables') {
      this.router.navigate(['/app/comptabilite/saisie', r['id']]);
      return;
    }
    this.dialog.open(ResourceFormDialogComponent, { data: { table: this.table, id: r['id'], fixe: this.fixe }, width: '860px', maxWidth: '96vw', autoFocus: false })
      .afterClosed().subscribe(ok => { if (ok) { this.options.invalider(this.table); this.charger(); } });
  }

  supprimer(r: Record<string, any>): void {
    const nom = (this.meta.codeField && r[this.meta.codeField]) || (this.meta.labelField && r[this.meta.labelField]) || `#${r['id']}`;
    this.dialogs.confirmer({ titre: 'Supprimer', message: `« ${nom} » sera placé dans la corbeille (restaurable).`, danger: true, motif: 'optionnel', confirmer: 'Supprimer', icone: 'delete' })
      .subscribe(res => this.api.delete(`${this.meta.path}/${r['id']}`, { motif: res.motif }).subscribe(() => { this.options.invalider(this.table); this.charger(); }));
  }

  restaurer(r: Record<string, any>): void {
    this.api.post(`${this.meta.path}/${r['id']}/restaurer`).subscribe(() => this.charger());
  }

  lancer(a: RowAction, r: Record<string, any>): void {
    this.actions.executer(a, r).subscribe({ next: () => this.charger(), complete: () => void 0 });
  }

  exporter(format: 'xlsx' | 'csv'): void {
    const p = this.parametres();
    delete p['page'];
    delete p['size'];
    // Excel : format du canevas CEFORE-RUSI correspondant à la liste (filtres de dates et de caisse / banque / période repris)
    if (format === 'xlsx' && !this.corbeille() && this.canevas.pour(this.table)) {
      this.canevas.exporterListe(this.table, p).catch((e: any) => {
        if (!e?.status) { console.error(e); }
      });
      return;
    }
    // export lisible : colonnes affichées, avec leurs libellés (les identifiants sont remplacés par code — libellé côté serveur)
    const net = (x: string) => (x ?? '').replace(/[|;]/g, ' ');
    const colonnes = this.colonnes.filter(c => c.name !== 'id')
      .map(c => [c.name, net(c.label), c.type, c.fk ?? ''].join('|')).join(';');
    this.api.download(`${this.meta.path}/export`, { ...p, format, colonnes, titre: this.meta.label }, `${this.table}.${format}`).subscribe();
  }

  numerique(f: FieldMeta): boolean {
    return f.type === 'decimal' || f.type === 'int';
  }
}
