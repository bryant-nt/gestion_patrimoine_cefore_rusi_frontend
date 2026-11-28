import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { Observable, EMPTY, of, switchMap, tap, map } from 'rxjs';
import { ApiService } from '../api/api.service';
import { AuthService } from '../auth/auth.service';
import { DialogService } from './dialog.service';
import { RowAction, ROW_ACTIONS } from '../metadata/row-actions';
import { ResultDialogComponent } from '../../shared/components/result-dialog.component';
import { NotifyService } from './notify.service';

/** Exécute les actions métier des lignes (workflow, comptabilisation, paiements…) avec confirmation et saisie des paramètres. */
@Injectable({ providedIn: 'root' })
export class RowActionService {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private dialogs = inject(DialogService);
  private dialog = inject(MatDialog);
  private router = inject(Router);
  private notify = inject(NotifyService);

  pour(table: string, ligne: Record<string, any> | null): RowAction[] {
    return (ROW_ACTIONS[table] ?? []).filter(a => this.auth.has(a.permission)
      && (!a.statuts || !ligne || ligne['statut'] === undefined || ligne['statut'] === null || a.statuts.includes(ligne['statut'])));
  }

  /** Émet une valeur quand l'action a réussi (pour recharger la liste). */
  executer(a: RowAction, ligne: Record<string, any>): Observable<unknown> {
    const url = a.url.replace('{id}', String(ligne['id']));
    if (a.route) {
      const cible = a.route.replace('{id}', String(ligne['id']));
      this.router.navigateByUrl(cible);
      return EMPTY;
    }
    if (a.telechargement) {
      return this.api.download(url, undefined, `${a.cle}-${ligne['id']}.pdf`, true);
    }
    const parametres$: Observable<{ corps?: unknown; requete?: Record<string, any> } | null> = this.parametres(a);
    return parametres$.pipe(
      switchMap(p => {
        if (!p) { return EMPTY; }
        if (a.methode === 'GET') {
          return this.api.get<unknown>(url, p.requete).pipe(tap(r => this.afficher(a.libelle, r)));
        }
        return this.api.post<unknown>(url, p.corps ?? {}, p.requete).pipe(tap(r => {
          if (r !== null && r !== undefined && typeof r === 'object' && Object.keys(r as object).length) {
            this.afficher(a.libelle, r);
          } else if (typeof r === 'string' && r) {
            this.afficher(a.libelle, { resultat: r });
          }
        }));
      }));
  }

  afficher(titre: string, valeur: unknown): void {
    this.dialog.open(ResultDialogComponent, { data: { titre, valeur }, width: '560px', maxWidth: '95vw' });
  }

  private parametres(a: RowAction): Observable<{ corps?: unknown; requete?: Record<string, any> } | null> {
    if (a.corps === 'motif' || a.corps === 'motifOptionnel') {
      return this.dialogs.confirmer({ titre: a.libelle, message: a.confirmation ?? 'Indiquez le motif de cette opération.', danger: a.danger,
        motif: a.corps === 'motif' ? 'obligatoire' : 'optionnel', confirmer: a.libelle }).pipe(map(r => ({ corps: { motif: r.motif } })));
    }
    if (Array.isArray(a.corps) || a.requete) {
      const champs = [...(Array.isArray(a.corps) ? a.corps : []), ...(a.requete ?? [])];
      return this.dialogs.formulaire<Record<string, any>>({ titre: a.libelle, description: a.confirmation, champs, icone: a.icone, danger: a.danger, valider: a.libelle })
        .pipe(map(v => {
          const corps: Record<string, any> = {};
          const requete: Record<string, any> = {};
          for (const c of Array.isArray(a.corps) ? a.corps : []) { corps[c.name] = v[c.name]; }
          for (const c of a.requete ?? []) { requete[c.name] = v[c.name]; }
          if (corps['montant'] !== undefined && corps['observations'] !== undefined && a.cle === 'fermer') { /* CaisseRequest */ }
          return { corps, requete };
        }));
    }
    if (a.confirmation || a.danger) {
      return this.dialogs.confirmer({ titre: a.libelle, message: a.confirmation ?? 'Confirmer cette opération ?', danger: a.danger, confirmer: a.libelle })
        .pipe(map(() => ({})));
    }
    return of({});
  }

  info(m: string): void {
    this.notify.info(m);
  }
}
