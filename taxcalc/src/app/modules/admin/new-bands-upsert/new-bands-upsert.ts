import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router } from '@angular/router';
import { AdminTaxService, UpsertBandSetDto, UpsertBandSetEntry } from '../admin-tax.service';
import { SnackbarService } from '../../../core/notification/snackbar.service';



// --- Validators ---
function integerValidator(ctrl: AbstractControl): ValidationErrors | null {
  const v = ctrl.value;
  if (v === null || v === undefined || v === '') return null;
  return Number.isInteger(Number(v)) ? null : { integer: true };
}


function upperGreaterThanLower(group: AbstractControl): ValidationErrors | null {
  const lower = group.get('lowerLimit')?.value;
  const upper = group.get('upperLimit')?.value;
  if (upper == null || upper === '') return null;
  if (lower == null || lower === '') return null;
  return Number(upper) > Number(lower) ? null : { upperNotGreater: true };
}


function bandSetValidator(arr: AbstractControl): ValidationErrors | null {
  const fa = arr as FormArray<FormGroup>;
  if (!fa || fa.length === 0) return null;


  const rows = fa.controls
    .map((g) => ({
      lower: Number(g.get('lowerLimit')?.value),
      upper: g.get('upperLimit')?.value === '' ? null : (g.get('upperLimit')?.value == null ? null : Number(g.get('upperLimit')?.value)),
    }))
    .sort((a, b) => a.lower - b.lower);


  let openEndedCount = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.upper == null) {
      openEndedCount++;
      if (i !== rows.length - 1) return { openEndedNotLast: true };
    } else {
      if (r.upper <= r.lower) return { someUpperNotGreater: true };
      if (i < rows.length - 1) {
        const next = rows[i + 1];
        if (next.lower !== r.upper) return { nonContiguous: true };
      }
    }
  }
  if (openEndedCount > 1) return { multipleOpenEnded: true };
  return null;
}


@Component({
  selector: 'app-new-bands-upsert',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSlideToggleModule,
    MatIconModule,
  ],
  templateUrl: './new-bands-upsert.html',
  styleUrl: './new-bands-upsert.scss'
})

export class NewBandsUpsertComponent {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  router = inject(Router);
  private api = inject(AdminTaxService);
  private toast = inject(SnackbarService);

  pending = signal(false);


  bands = this.fb.array<FormGroup<{
    name: FormControl<string>;
    lowerLimit: FormControl<number | null>;
    upperLimit: FormControl<number | null>;
    ratePercent: FormControl<number | null>;
    isActive: FormControl<boolean>;
  }>>([], { validators: [bandSetValidator] });


  form = this.fb.group({ bands: this.bands });

  constructor() {
    this.addBand();
  }

  private makeRow(init?: Partial<UpsertBandSetEntry>): FormGroup<any> {
    return this.fb.group({
      name: new FormControl<string>(init?.name ?? '', { nonNullable: true, validators: [Validators.required] }),
      lowerLimit: new FormControl<number | null>(init?.lowerLimit ?? null, { validators: [Validators.required, Validators.min(0), integerValidator] }),
      upperLimit: new FormControl<number | null>(init?.upperLimit ?? null, { validators: [integerValidator] }),
      ratePercent: new FormControl<number | null>(init?.ratePercent ?? null, { validators: [Validators.required, Validators.min(0), integerValidator] }),
      isActive: new FormControl<boolean>(init?.isActive ?? true, { nonNullable: true })
    }, { validators: [upperGreaterThanLower] });
  }


  addBand(init?: Partial<UpsertBandSetEntry>) {
    this.bands.push(this.makeRow(init));
    this.sortByLower();
  }


  removeBand(i: number) {
    this.bands.removeAt(i);
    this.bands.updateValueAndValidity();
  }


  duplicateBand(i: number) {
    const v = this.bands.at(i).value as UpsertBandSetEntry;
    this.addBand({ ...v, name: v.name + ' (copy)' });
  }

  sortByLower() {
    const items = this.bands.controls
      .slice()
      .sort((a, b) => Number(a.get('lowerLimit')?.value ?? Number.MIN_SAFE_INTEGER)
        - Number(b.get('lowerLimit')?.value ?? Number.MIN_SAFE_INTEGER));
    this.bands.clear({ emitEvent: false });
    for (const it of items) this.bands.push(it, { emitEvent: false });
    this.bands.updateValueAndValidity();
  }


  autoFillNextLower(i: number) {
    const upper = this.bands.at(i).get('upperLimit')?.value;
    if (upper == null || i >= this.bands.length - 1) return;
    const next = this.bands.at(i + 1);
    next.get('lowerLimit')?.setValue(upper);
  }


  get arrayErrors(): string[] {
    const e = this.bands.errors;
    if (!e) return [];
    const map: Record<string, string> = {
      nonContiguous: 'Bands must be contiguous: each upper = next lower.',
      multipleOpenEnded: 'Only one open-ended (∞) band is allowed.',
      openEndedNotLast: 'Open-ended band must be last.',
      someUpperNotGreater: 'Each upper must be greater than its lower.',
    };
    return Object.keys(e).map(k => map[k] ?? k);
  }

  async onSave() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.pending.set(true);
    try {
      const payload: UpsertBandSetDto = {
        bands: this.bands.getRawValue().map(r => ({
          name: r.name,
          lowerLimit: Number(r.lowerLimit),
          upperLimit: r.upperLimit == null ? null : Number(r.upperLimit),
          ratePercent: Number(r.ratePercent),
          isActive: !!r.isActive
        }))
      }
      // POST create-all endpoint (no ids)
      await this.api.replaceAll(payload).toPromise();


      // Navigate back to listing
      this.router.navigateByUrl('/admin/bands');
      console.log('Create-all payload', payload);
    } finally {
      this.pending.set(false);
    }
  }
}