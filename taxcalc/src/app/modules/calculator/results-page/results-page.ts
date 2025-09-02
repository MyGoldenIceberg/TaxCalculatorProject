import { Component , computed, inject, signal} from '@angular/core';
import { CommonModule, CurrencyPipe, NgIf, NgFor } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';

type Maybe<T> = T | null | undefined;

export interface TaxBreakdownItem {
  bandName: string;
  bandLower: number;
  bandUpper?: number | null;
  ratePercent: number;
  bandPortion: number;
  bandTax: number;
}
export interface CalculateTaxResponse {
  grossAnnual: number;
  grossMonthly: number;
  netAnnual: number;
  netMonthly: number;
  annualTax: number;
  monthlyTax: number;
  breakdown: TaxBreakdownItem[];
}

@Component({
  selector: 'app-results-page',
  standalone: true,
  imports: [
    CommonModule, 
    MatCardModule, 
    CurrencyPipe,
    NgIf,
    RouterLink,
    MatTableModule, 
    MatButtonModule, 
    MatDividerModule
  ],
  templateUrl: './results-page.html',
  styleUrl: './results-page.scss'
})
export class ResultsPage {
private router = inject(Router);

  private initial: Maybe<CalculateTaxResponse> = (history.state?.result as Maybe<CalculateTaxResponse>);
  result = signal<Maybe<CalculateTaxResponse>>(this.initial);

  displayedColumns = ['band', 'range', 'rate', 'portion', 'tax'];

  formatRange(lower: number, upper?: number | null): string {
    if (upper === null || upper === undefined) return `£${this.format(lower)}+`;
    return `£${this.format(lower)}–£${this.format(upper)}`;
  }
  private format(v: number): string {
    // Simple thousands formatting without currency symbol
    return v.toLocaleString('en-GB', { maximumFractionDigits: 0 });
  }
  exportCsv() {
    const r = this.result();
    if (!r) return;
    const header = ['Band', 'Range', 'Rate (%)', 'Portion', 'Tax'];
    const rows = r.breakdown.map(b => ([
      b.bandName,
      this.formatRange(b.bandLower, b.bandUpper),
      b.ratePercent.toString(),
      b.bandPortion.toFixed(2),
      b.bandTax.toFixed(2),
    ]));
    const csv = [header, ...rows, ['', '', '', 'Total annual tax', r.annualTax.toFixed(2)]]
      .map(row => row.map(cell => `"${cell.replace?.(/"/g, '""') ?? cell}"`).join(','))
      .join('\r\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'tax-breakdown.csv';
    a.click();
    URL.revokeObjectURL(url);
  }
}
