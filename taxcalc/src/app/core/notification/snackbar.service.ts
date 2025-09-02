import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class SnackbarService {
  private snack = inject(MatSnackBar);

  info(message: string, action = 'OK', ms = 3500)  { this.snack.open(message, action, { duration: ms }); }
  error(message: string, action = 'Dismiss', ms = 5500) { this.snack.open(message, action, { duration: ms, panelClass: ['mat-mdc-snack-bar-container', 'snack-error'] }); }
}
