import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable, filter, map } from 'rxjs';
import { ConfirmData, ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { FormDialogComponent, FormDialogData } from '../../shared/components/form-dialog.component';

/** Raccourcis pour les boîtes de dialogue. */
@Injectable({ providedIn: 'root' })
export class DialogService {
  private dialog = inject(MatDialog);

  /** Émet { motif } si l'utilisateur confirme. */
  confirmer(data: ConfirmData): Observable<{ motif: string | null }> {
    return this.dialog.open(ConfirmDialogComponent, { data, width: '480px', maxWidth: '95vw' }).afterClosed().pipe(
      filter(r => !!r), map(r => r as { motif: string | null }));
  }

  formulaire<T = Record<string, unknown>>(data: FormDialogData, largeur = '640px'): Observable<T> {
    return this.dialog.open(FormDialogComponent, { data, width: largeur, maxWidth: '95vw', autoFocus: false }).afterClosed().pipe(
      filter(r => !!r), map(r => r as T));
  }
}
