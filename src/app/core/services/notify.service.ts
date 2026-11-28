import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

/** Messages éphémères (succès, erreurs, informations). */
@Injectable({ providedIn: 'root' })
export class NotifyService {
  private snack = inject(MatSnackBar);

  success(message: string): void {
    this.snack.open(message, 'OK', { duration: 3500, panelClass: ['snack-success'], horizontalPosition: 'right', verticalPosition: 'top' });
  }

  error(message: string): void {
    this.snack.open(message, 'Fermer', { duration: 7000, panelClass: ['snack-error'], horizontalPosition: 'right', verticalPosition: 'top' });
  }

  info(message: string): void {
    this.snack.open(message, 'OK', { duration: 3500, panelClass: ['snack-info'], horizontalPosition: 'right', verticalPosition: 'top' });
  }
}
