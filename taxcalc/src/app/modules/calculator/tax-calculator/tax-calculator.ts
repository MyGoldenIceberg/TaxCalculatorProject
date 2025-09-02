import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { SnackbarService } from '../../../core/notification/snackbar.service';
import { TaxService } from '../tax.service';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-tax-calculator',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule],
  templateUrl: './tax-calculator.html',
  styleUrls: ['./tax-calculator.scss']
})
export class TaxCalculator {
  private fb = inject(FormBuilder);
  private taxService = inject(TaxService);
  private router = inject(Router);
  private toast = inject(SnackbarService);

  pending = signal(false);

  form = this.fb.group({
    grossAnnualSalary: [null, [Validators.required, Validators.min(0)]]
  });

  async onSubmit() {
    if (this.form.invalid) return;
    this.pending.set(true);
    try {
      const req = { grossAnnualSalary: this.form.value.grossAnnualSalary! };
      const { payload } = await firstValueFrom(this.taxService.calculate(req)); 
    await this.router.navigate(['/results-page'], { state: { result: payload } });

      // store result in navigation state so ResultsPage can render
      this.router.navigate(['/results-page'], { state: { result: payload } });
    } catch (e) {
      this.toast.error('Failed to calculate tax. Please try again.');
      console.error(e);
    } finally {
      this.pending.set(false);
    }
  }
}
