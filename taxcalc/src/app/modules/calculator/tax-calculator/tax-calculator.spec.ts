import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { TaxCalculator } from './tax-calculator';
import { TaxService } from '../tax.service';
import { SnackbarService } from '../../../core/notification/snackbar.service';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

class TaxServiceMock {
  calculate = jasmine.createSpy('calculate');
}

class SnackbarServiceMock {
  error = jasmine.createSpy('error');
}

describe('TaxCalculator (standalone)', () => {
  let component: TaxCalculator;
  let taxService: TaxServiceMock;
  let router: Router;
  let toast: SnackbarServiceMock;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        TaxCalculator,          // standalone component under test
        RouterTestingModule,    // provides Router
      ],
      providers: [
        { provide: TaxService, useClass: TaxServiceMock },
        { provide: SnackbarService, useClass: SnackbarServiceMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TaxCalculator);
    component = fixture.componentInstance;

    taxService = TestBed.inject(TaxService) as any;
    router = TestBed.inject(Router);
    toast = TestBed.inject(SnackbarService) as any;

    // Silence console.error during error-path tests (optional)
    spyOn(console, 'error');
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    // default form state
    expect(component.form.valid).toBeFalse();
    expect(component.pending()).toBeFalse();
  });

  it('onSubmit does nothing when form is invalid', async () => {
    // No value set -> invalid
    const navSpy = spyOn(router, 'navigate');

    await component.onSubmit();

    expect(taxService.calculate).not.toHaveBeenCalled();
    expect(navSpy).not.toHaveBeenCalled();
    expect(component.pending()).toBeFalse();
  });

  it('onSubmit (happy path): calls calculate, navigates with payload, toggles pending', async () => {
    const payload = { some: 'result' };
    taxService.calculate.and.returnValue(of({ payload }));

    const navSpy = spyOn(router, 'navigate').and.resolveTo(true);

    (component.form as any).setValue({ grossAnnualSalary: 90000 });
    expect(component.form.valid).toBeTrue();

    const pendingBefore = component.pending();
    const submit = component.onSubmit();
    // pending flips to true immediately
    expect(component.pending()).toBeTrue();
    await submit;

    // calculate called with DTO { grossAnnualSalary }
    expect(taxService.calculate).toHaveBeenCalledOnceWith({ grossAnnualSalary: 90000 });

    // component currently calls navigate twice (one awaited, one again afterwards)
    expect(navSpy).toHaveBeenCalledTimes(2);
    for (const call of navSpy.calls.all()) {
      expect(call.args[0]).toEqual(['/results-page']);
      expect(call.args[1]).toEqual({ state: { result: payload } });
    }

    // pending returns to false
    expect(pendingBefore).toBeFalse();
    expect(component.pending()).toBeFalse();
  });

  it('onSubmit (error path): ...', async () => {
    const fixture = TestBed.createComponent(TaxCalculator);
    const component = fixture.componentInstance;
    const taxService = TestBed.inject(TaxService) as any;
    const router = TestBed.inject(Router);
    const toast = TestBed.inject(SnackbarService) as any;

    taxService.calculate.and.returnValue(throwError(() => new Error('boom')));
    spyOn(router, 'navigate').and.resolveTo(true);

    (component.form as any).setValue({ grossAnnualSalary: 100000 });
    await component.onSubmit();

    expect(taxService.calculate).toHaveBeenCalledTimes(1);
    expect(taxService.calculate).toHaveBeenCalledWith({ grossAnnualSalary: 100000 });
    expect(toast.error).toHaveBeenCalledWith('Failed to calculate tax. Please try again.');
  });
});
