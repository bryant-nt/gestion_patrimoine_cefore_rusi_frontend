import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { forkJoin } from 'rxjs';
import { MATERIAL } from '../../shared/material';
import { ApiService } from '../../core/api/api.service';
import { AuthService } from '../../core/auth/auth.service';
import { OptionsService } from '../../core/services/options.service';
import { DialogService } from '../../core/services/dialog.service';
import { RowActionService } from '../../core/services/row-action.service';
import { Registry } from '../../core/metadata/resource-registry';
import { FieldMeta, ResourceMeta } from '../../core/metadata/resource.model';
import { RowAction } from '../../core/metadata/row-actions';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusChipComponent } from '../../shared/components/status-chip.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { formatAuto, formatValeur, libelleCle } from '../../shared/components/value';
import { ResourceTableComponent } from './resource-table.component';
import { ResourceFormDialogComponent } from './resource-form-dialog.component';
import { DateFrPipe } from '../../shared/pipes/date-fr.pipe';

/** Fiche détaillée d'un enregistrement : données, lignes rattachées, documents (GED), circuit de validation et historique. */
@Component({
  selector: 'app-resource-detail-page',
  standalone: true,
  imports: [...MATERIAL, PageHeaderComponent, StatusChipComponent, EmptyStateComponent, ResourceTableComponent, DateFrPipe],
  templateUrl: './resource-detail.page.html',
  styleUrl: './resource-detail.page.scss'
})
export class ResourceDetailPage implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ApiService);
  auth = inject(AuthService);
  private options = inject(OptionsService);
  private dialogs = inject(DialogService);
  private dialog = inject(MatDialog);
  private actions = inject(RowActionService);
  private destroy = inject(DestroyRef);

  meta!: ResourceMeta;
  id = 0;
  readonly ligne = signal<Record<string, any> | null>(null);
  readonly documents = signal<Record<string, any>[]>([]);
  readonly workflow = signal<{ instances?: Record<string, any>[]; actions?: Record<string, any>[] }>({});
  readonly fk = signal(0);
  readonly titre = computed(() => {
    const l = this.ligne();
    if (!l || !this.meta) { return ''; }
    const code = this.meta.codeField ? l[this.meta.codeField] : null;
    const lib = this.meta.labelField ? l[this.meta.labelField] : null;
    const prenom = this.meta.table === 'utilisateurs' || this.meta.table === 'employes' ? l['prenom'] : null;
    return [code, prenom, lib].filter(Boolean).join(' — ') || `${this.meta.label} #${l['id']}`;
  });
  module() { return Registry.module(this.meta?.module ?? ''); }
  champs: FieldMeta[] = [];
  enfants: { table: string; field: string; label: string; fixe: Record<string, unknown> }[] = [];
  fixeAudit: Record<string, unknown> = {};
  lib = libelleCle;
  fmt = formatAuto;

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroy)).subscribe(p => {
      const m = Registry.get(p.get('table') ?? '');
      if (!m) { return; }
      this.meta = m;
      this.id = Number(p.get('id'));
      this.champs = m.fields.filter(f => f.type !== 'password');
      this.fixeAudit = { tableConcernee: m.table, enregistrementId: this.id };
      this.enfants = m.children.map(c => ({ ...c, label: c.label ?? Registry.get(c.table)?.label ?? c.table, fixe: { [c.field]: this.id } as Record<string, unknown> }))
        .filter(c => this.auth.can(Registry.get(c.table)!.permission, 'CONSULTER'));
      this.charger();
    });
  }

  charger(): void {
    this.api.get<Record<string, any>>(`${this.meta.path}/${this.id}`).subscribe(l => {
      this.ligne.set(l);
      const fks = this.champs.filter(f => f.type === 'fk' && l[f.name] !== null && l[f.name] !== undefined);
      if (fks.length) {
        forkJoin(fks.map(f => this.options.resoudre(f.fk!, [l[f.name]]))).subscribe({ next: () => this.fk.update(x => x + 1), error: () => void 0 });
      }
    });
    if (this.auth.has('DOCUMENTS_CONSULTER')) {
      this.api.get<Record<string, any>[]>('/api/v1/ged/operations/lies', { table: this.meta.table, id: this.id }).subscribe({ next: d => this.documents.set(d ?? []), error: () => void 0 });
    }
    this.api.get<any>('/api/v1/workflow/operations/historique', { table: this.meta.table, id: this.id }).subscribe({ next: w => this.workflow.set(w ?? {}), error: () => void 0 });
  }

  valeur(f: FieldMeta): string {
    const l = this.ligne();
    if (!l) { return ''; }
    const v = l[f.name];
    if (f.type === 'fk') {
      this.fk();
      return v === null || v === undefined ? '' : this.options.texte(f.fk!, v);
    }
    return formatValeur(v, f);
  }

  lienFk(f: FieldMeta): string[] | null {
    const v = this.ligne()?.[f.name];
    return f.type === 'fk' && v ? ['/app/r', f.fk!, String(v)] : null;
  }

  aller(f: FieldMeta): void {
    const l = this.lienFk(f);
    if (l) { this.router.navigate(l); }
  }

  get actionsDisponibles(): RowAction[] {
    return this.actions.pour(this.meta.table, this.ligne());
  }

  peutModifier(): boolean {
    return !this.meta.readOnly && this.auth.can(this.meta.permission, 'MODIFIER');
  }

  modifier(): void {
    if (this.meta.table === 'pieces_comptables') {
      this.router.navigate(['/app/comptabilite/saisie', this.id]);
      return;
    }
    this.dialog.open(ResourceFormDialogComponent, { data: { table: this.meta.table, id: this.id }, width: '860px', maxWidth: '96vw', autoFocus: false })
      .afterClosed().subscribe(ok => { if (ok) { this.charger(); } });
  }

  supprimer(): void {
    this.dialogs.confirmer({ titre: 'Supprimer', message: `« ${this.titre()} » sera placé dans la corbeille.`, danger: true, motif: 'optionnel', confirmer: 'Supprimer', icone: 'delete' })
      .subscribe(r => this.api.delete(`${this.meta.path}/${this.id}`, { motif: r.motif }).subscribe(() => this.router.navigate(['/app/r', this.meta.table])));
  }

  lancer(a: RowAction): void {
    this.actions.executer(a, this.ligne()!).subscribe(() => this.charger());
  }

  demarrerWorkflow(): void {
    this.dialogs.confirmer({ titre: 'Circuit de validation', message: 'Soumettre cet enregistrement au circuit de validation paramétré ?', motif: 'optionnel', confirmer: 'Démarrer', icone: 'account_tree' })
      .subscribe(r => this.api.post('/api/v1/workflow/operations/demarrer', { table: this.meta.table, id: this.id, commentaire: r.motif }).subscribe(() => this.charger()));
  }

  televerser(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const f = input.files?.[0];
    if (!f) { return; }
    const fd = new FormData();
    fd.append('fichier', f);
    fd.append('titre', f.name);
    fd.append('table', this.meta.table);
    fd.append('enregistrementId', String(this.id));
    this.api.upload('/api/v1/ged/operations/documents', fd).subscribe(() => { input.value = ''; this.charger(); });
  }

  telecharger(d: Record<string, any>): void {
    this.api.download(`/api/v1/ged/operations/documents/${d['id']}/telecharger`, undefined, d['nom_fichier'] ?? 'document').subscribe();
  }

  taille(o: number): string {
    if (!o) { return ''; }
    return o > 1048576 ? (o / 1048576).toFixed(1) + ' Mo' : Math.ceil(o / 1024) + ' Ko';
  }

  retour(): void {
    this.router.navigate(['/app/r', this.meta.table]);
  }
}
