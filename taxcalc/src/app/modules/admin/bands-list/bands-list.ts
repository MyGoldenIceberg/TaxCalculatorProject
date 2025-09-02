import { Component, OnInit, inject, signal, computed, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDialog, MatDialogModule, MAT_DIALOG_DATA, MatDialogClose} from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AdminTaxService, TaxBand } from '../admin-tax.service';
import { SnackbarService } from '../../../core/notification/snackbar.service';

@Component({
  selector: 'app-bands-list',
  imports: [
    CommonModule,
    MatButtonModule,
    MatTableModule,      
    MatTooltipModule 
  ],
  templateUrl: './bands-list.html',
  styleUrl: './bands-list.scss'
})
export class BandsList implements OnInit {
  private api = inject(AdminTaxService);
  private toast = inject(SnackbarService);
  private router = inject(Router);
  private dialog = inject(MatDialog);

  bands = signal<TaxBand[]>([]);
  cols = ['order','name','lower','upper','rate','active'];

  async ngOnInit() {
    await this.load();
  }

  async load() {
    try {
      const data = await this.api.getBands().toPromise();
      // Ensure display order by lowerLimit
      this.bands.set((data ?? []).slice().sort((a,b) => a.lowerLimit - b.lowerLimit));
    } catch (e) {
      this.toast.error('Failed to load bands.');
      console.error(e);
    }
  }

  newBand() { this.router.navigateByUrl('/admin/bands/new'); }
  

  async archiveBand(row: TaxBand) {
    const ok = await confirmDialog(this.dialog, `Archive "${row.name}"? This will hide it from calculations.`);
    if (!ok) return;
    try {
      await this.api.archiveBand(row.id).toPromise();
      this.toast.info('Band archived.');
      this.load();
    } catch (e) {
      this.toast.error('Failed to archive band.');
      console.error(e);
    }
  }

  validateSet() {
    const issues = validateBands(this.bands());
    if (issues.length === 0) {
      this.toast.info('Band set looks valid.');
    } else {
      this.toast.error(issues.join('\n'));
    }
  }
}

/* ---------- Local validation helpers (mirror server rules) ---------- */

function validateBands(bands: TaxBand[]): string[] {
  const msgs: string[] = [];
  if (!bands.length) { msgs.push('No bands defined.'); return msgs; }

  const ordered = bands.slice().sort((a,b) => a.lowerLimit - b.lowerLimit);

  // Exactly one open-ended band and it must be last
  const openEnded = ordered.filter(b => b.upperLimit == null);
  if (openEnded.length !== 1) msgs.push('Exactly one open-ended (∞) band is required.');
  if (openEnded.length === 1 && ordered[ordered.length - 1].id !== openEnded[0].id)
    msgs.push('Open-ended (∞) band must be the last band.');

  // Contiguity & overlap checks
  for (let i = 0; i < ordered.length - 1; i++) {
    const a = ordered[i], n = ordered[i+1];
    if (a.upperLimit == null) msgs.push(`Band "${a.name}" is open-ended but not last.`);
    else {
      if (a.upperLimit > n.lowerLimit) msgs.push(`Overlap: "${a.name}" upper (${a.upperLimit}) > next lower (${n.lowerLimit}).`);
      if (a.upperLimit < n.lowerLimit) msgs.push(`Gap: "${a.name}" upper (${a.upperLimit}) != next lower (${n.lowerLimit}).`);
    }
  }
  return msgs;
}

/* ---------- Tiny confirm dialog utility ---------- */

import { firstValueFrom } from 'rxjs';
import { MatDialogRef } from '@angular/material/dialog';
import { Component as NgComp } from '@angular/core';
import { MatDialogActions, MatDialogContent, MatDialogTitle } from '@angular/material/dialog';

async function confirmDialog(dialog: MatDialog, message: string): Promise<boolean> {
  const ref = dialog.open(ConfirmDialogComponent, { data: { message } });
  const res = await firstValueFrom(ref.afterClosed());
  return !!res;
}

@NgComp({
  standalone: true,
  selector: 'app-confirm-dialog',
  imports: [
    MatDialogModule,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatDialogClose,      
    MatButtonModule
  ],
  template: `
    <h2 mat-dialog-title>Confirm</h2>
    <div mat-dialog-content>{{ data.message }}</div>
    <div mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-flat-button color="warn" [mat-dialog-close]="true">Proceed</button>
    </div>
  `
})
class ConfirmDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<ConfirmDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { message: string }
  ) {}
}