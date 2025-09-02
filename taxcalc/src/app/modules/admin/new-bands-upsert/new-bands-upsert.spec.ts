import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';
import { NewBandsUpsertComponent } from './new-bands-upsert';
import { AdminTaxService } from '../admin-tax.service';
import { SnackbarService } from '../../../core/notification/snackbar.service';
import { FormArray, FormGroup } from '@angular/forms';

class AdminTaxServiceMock {
  replaceAll = jasmine.createSpy('replaceAll').and.returnValue(of(void 0));
}
class SnackbarServiceMock {
  info = jasmine.createSpy('info');
  error = jasmine.createSpy('error');
}

describe('NewBandsUpsertComponent (standalone)', () => {
  let component: NewBandsUpsertComponent;
  let router: Router;
  let api: AdminTaxServiceMock;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NewBandsUpsertComponent, RouterTestingModule],
      providers: [
        { provide: AdminTaxService, useClass: AdminTaxServiceMock },
        { provide: SnackbarService, useClass: SnackbarServiceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(NewBandsUpsertComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    api = TestBed.inject(AdminTaxService) as any;

    // keep console clean
    spyOn(console, 'log');
  });

  function rowAt(i: number) {
    return component.bands.at(i) as FormGroup;
  }

  function setRow(
    i: number,
    v: Partial<{ name: string; lowerLimit: number | null; upperLimit: number | null; ratePercent: number | null; isActive: boolean; }>
  ) {
    const r = rowAt(i);
    r.patchValue(v);
    r.updateValueAndValidity();
    component.bands.updateValueAndValidity();
  }

  it('should create with one initial row', () => {
    expect(component).toBeTruthy();
    expect(component.bands instanceof FormArray).toBeTrue();
    expect(component.bands.length).toBe(1);
    // initial row invalid (required fields missing)
    expect(component.form.invalid).toBeTrue();
  });

  it('integerValidator & upperGreaterThanLower: valid integers and upper>lower', () => {
    setRow(0, { name: 'A', lowerLimit: 0, upperLimit: 10000, ratePercent: 5, isActive: true });
    expect(rowAt(0).valid).toBeTrue();
  });

  it('integerValidator: flags non-integer values', () => {
    setRow(0, { name: 'A', lowerLimit: 0.5, upperLimit: 10000, ratePercent: 5, isActive: true });
    expect(rowAt(0).get('lowerLimit')?.errors?.['integer']).toBeTrue();

    setRow(0, { lowerLimit: 0, upperLimit: 10000.3 });
    expect(rowAt(0).get('upperLimit')?.errors?.['integer']).toBeTrue();

    setRow(0, { upperLimit: 10000, ratePercent: 7.2 });
    expect(rowAt(0).get('ratePercent')?.errors?.['integer']).toBeTrue();
  });

  it('upperGreaterThanLower: flags when upper <= lower', () => {
    setRow(0, { name: 'A', lowerLimit: 100, upperLimit: 100, ratePercent: 5 });
    expect(rowAt(0).errors?.['upperNotGreater']).toBeTrue();

    setRow(0, { upperLimit: 50 });
    expect(rowAt(0).errors?.['upperNotGreater']).toBeTrue();
  });

  it('bandSetValidator: happy path contiguous with single open-ended last', () => {
    // Clear and build 2 rows: [0..10000], [10000..∞)
    component.bands.clear();
    component.addBand({ name: 'A', lowerLimit: 0, upperLimit: 10000, ratePercent: 5, isActive: true });
    component.addBand({ name: 'B', lowerLimit: 10000, upperLimit: null, ratePercent: 10, isActive: true });

    expect(component.bands.errors).toBeNull();
    expect(component.arrayErrors.length).toBe(0);
  });

  it('bandSetValidator: non-contiguous flagged', () => {
    component.bands.clear();
    component.addBand({ name: 'A', lowerLimit: 0, upperLimit: 9000, ratePercent: 5, isActive: true });
    component.addBand({ name: 'B', lowerLimit: 10000, upperLimit: null, ratePercent: 10, isActive: true });

    expect(component.bands.errors?.['nonContiguous']).toBeTrue();
    expect(component.arrayErrors).toContain('Bands must be contiguous: each upper = next lower.');
  });

  it('bandSetValidator: open-ended not last flagged', () => {
    component.bands.clear();
    component.addBand({ name: 'A', lowerLimit: 0, upperLimit: null, ratePercent: 5, isActive: true });
    component.addBand({ name: 'B', lowerLimit: 0, upperLimit: 10000, ratePercent: 10, isActive: true });

    expect(component.bands.errors?.['openEndedNotLast']).toBeTrue();
    expect(component.arrayErrors).toContain('Open-ended band must be last.');
  });

  it('addBand pushes a row and sorts by lower', () => {
  component.bands.clear();

  component.addBand({ name: 'A', lowerLimit: 10000, upperLimit: 20000, ratePercent: 10, isActive: true });
  component.addBand({ name: 'B', lowerLimit: 0, upperLimit: 10000, ratePercent: 5, isActive: true });

  const lowers = component.bands.controls.map(c => c.get('lowerLimit')?.value);
  expect(lowers).toEqual([0, 10000]); // sorted ascending
});

  it('removeBand removes the selected row', () => {
    component.bands.clear();
    component.addBand({ name: 'A', lowerLimit: 0, upperLimit: 10000, ratePercent: 5, isActive: true });
    component.addBand({ name: 'B', lowerLimit: 10000, upperLimit: null, ratePercent: 10, isActive: true });

    expect(component.bands.length).toBe(2);
    component.removeBand(0);
    expect(component.bands.length).toBe(1);
    expect(rowAt(0).get('name')?.value).toBe('B');
  });

  it('duplicateBand clones values and appends " (copy)" to name', () => {
    component.bands.clear();
    component.addBand({ name: 'A', lowerLimit: 0, upperLimit: 10000, ratePercent: 5, isActive: true });
    expect(component.bands.length).toBe(1);

    component.duplicateBand(0);
    expect(component.bands.length).toBe(2);
    expect(rowAt(1).get('name')?.value).toBe('A (copy)');
    expect(rowAt(1).get('lowerLimit')?.value).toBe(0);
    expect(rowAt(1).get('upperLimit')?.value).toBe(10000);
    expect(rowAt(1).get('ratePercent')?.value).toBe(5);
  });

  it('autoFillNextLower sets next.lower = current.upper when applicable', () => {
    component.bands.clear();
    component.addBand({ name: 'A', lowerLimit: 0, upperLimit: 8000, ratePercent: 5, isActive: true });
    component.addBand({ name: 'B', lowerLimit: 0, upperLimit: null, ratePercent: 10, isActive: true });

    // Before autofill
    expect(rowAt(1).get('lowerLimit')?.value).toBe(0);

    component.autoFillNextLower(0);

    expect(rowAt(1).get('lowerLimit')?.value).toBe(8000);
  });

  it('arrayErrors gives empty list when no errors', () => {
    component.bands.clear();
    component.addBand({ name: 'A', lowerLimit: 0, upperLimit: 10000, ratePercent: 5, isActive: true });
    component.addBand({ name: 'B', lowerLimit: 10000, upperLimit: null, ratePercent: 10, isActive: true });

    expect(component.arrayErrors).toEqual([]);
  });

  it('onSave: invalid form marks all touched and does not call API', async () => {
    // Ensure invalid (initial row created by constructor is invalid)
    const markAllSpy = spyOn(component.form, 'markAllAsTouched').and.callThrough();
    const navSpy = spyOn(router, 'navigateByUrl').and.resolveTo(true);

    await component.onSave();

    expect(markAllSpy).toHaveBeenCalled();
    expect(api.replaceAll).not.toHaveBeenCalled();
    expect(navSpy).not.toHaveBeenCalled();
    expect(component.pending()).toBeFalse();
  });

  it('onSave: valid form calls replaceAll with mapped payload, navigates, toggles pending', async () => {
    component.bands.clear();
    component.addBand({ name: 'A', lowerLimit: 0, upperLimit: 10000, ratePercent: 5, isActive: true });
    component.addBand({ name: 'B', lowerLimit: 10000, upperLimit: null, ratePercent: 10, isActive: true });
    expect(component.form.valid).toBeTrue();

    const navSpy = spyOn(router, 'navigateByUrl').and.resolveTo(true);

    const pendingBefore = component.pending();
    const savePromise = component.onSave();
    expect(component.pending()).toBeTrue(); // set(true) immediately
    await savePromise;

    expect(api.replaceAll).toHaveBeenCalledTimes(1);

    // Validate payload shape/content
    const payload = api.replaceAll.calls.mostRecent().args[0];
    expect(Array.isArray(payload.bands)).toBeTrue();
    expect(payload.bands.length).toBe(2);
    expect(payload.bands[0]).toEqual(
      jasmine.objectContaining({ name: 'A', lowerLimit: 0, upperLimit: 10000, ratePercent: 5, isActive: true })
    );
    expect(payload.bands[1]).toEqual(
      jasmine.objectContaining({ name: 'B', lowerLimit: 10000, upperLimit: null, ratePercent: 10, isActive: true })
    );

    expect(navSpy).toHaveBeenCalledWith('/admin/bands');
    expect(pendingBefore).toBeFalse();
    expect(component.pending()).toBeFalse();
  });
});
