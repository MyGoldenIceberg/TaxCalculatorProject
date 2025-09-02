import { TestBed } from '@angular/core/testing';
import { of, throwError, Subject } from 'rxjs';
import { BandsList } from './bands-list';
import { AdminTaxService, TaxBand } from '../admin-tax.service';
import { SnackbarService } from '../../../core/notification/snackbar.service';
import { Router } from '@angular/router';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';

// ---------- Mocks ----------

class AdminTaxServiceMock {
  getBands = jasmine.createSpy().and.returnValue(of<TaxBand[]>([
    { id: 'b', name: 'B', lowerLimit: 10_000, upperLimit: 50_000, ratePercent: 10, isActive: true },
    { id: 'a', name: 'A', lowerLimit: 0, upperLimit: 9_999, ratePercent: 5, isActive: true },
  ]));
  archiveBand = jasmine.createSpy().and.returnValue(of(void 0));
}

class SnackbarServiceMock {
  info = jasmine.createSpy('info');
  error = jasmine.createSpy('error');
}

class RouterMock {
  navigateByUrl = jasmine.createSpy('navigateByUrl');
}

class MatDialogRefMock<T = unknown> {
  private _closed$ = new Subject<T | undefined>();
  afterClosed() { return this._closed$.asObservable(); }
  /** helper for tests */
  closeWith(value: T | undefined) { this._closed$.next(value); this._closed$.complete(); }
}

class MatDialogMock {
  lastOpenConfig: any;
  lastRef = new MatDialogRefMock<boolean>();
  open = jasmine.createSpy('open').and.callFake((_comp: any, config?: any) => {
    this.lastOpenConfig = config;
    return this.lastRef as unknown as MatDialogRef<any, any>;
  });
}

describe('BandsList', () => {
  let component: BandsList;
  let api: AdminTaxServiceMock;
  let toast: SnackbarServiceMock;
  let router: RouterMock;
  let dialog: MatDialogMock;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BandsList], // standalone component
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        RouterTestingModule,
        { provide: AdminTaxService, useClass: AdminTaxServiceMock },
        { provide: SnackbarService, useClass: SnackbarServiceMock },
        { provide: Router, useClass: RouterMock },
        { provide: MatDialog, useClass: MatDialogMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(BandsList);
    component = fixture.componentInstance;

    api = TestBed.inject(AdminTaxService) as any;
    toast = TestBed.inject(SnackbarService) as any;
    router = TestBed.inject(Router) as any;
    dialog = TestBed.inject(MatDialog) as any;
  });

  it('ngOnInit loads and sorts by lowerLimit asc', async () => {
    await component.ngOnInit();

    const rows = component.bands();
    expect(api.getBands).toHaveBeenCalled();
    expect(rows.length).toBe(2);
    // Should be sorted: lower 0 first
    expect(rows[0].name).toBe('A');
    expect(rows[1].name).toBe('B');
  });

  it('load() shows toast.error on failure', async () => {
    api.getBands = jasmine.createSpy().and.returnValue(throwError(() => new Error('boom')));

    await component.load();

    expect(toast.error).toHaveBeenCalledWith('Failed to load bands.');
    expect(component.bands().length).toBe(0); // remains default
  });

  it('newBand() navigates to /admin/bands/new', () => {
    component.newBand();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/admin/bands/new');
  });

  it('archiveBand() aborts when confirm dialog returns falsy', async () => {
    // open called; then afterClosed emits false
    const ref = dialog.lastRef;
    const archiveSpy = api.archiveBand;

    const row: TaxBand = { id: 'x', name: 'X', lowerLimit: 0, upperLimit: null, ratePercent: 5, isActive: true };
    const pending = component.archiveBand(row);
    ref.closeWith(false); // user canceled
    await pending;

    expect(dialog.open).toHaveBeenCalled();
    expect(archiveSpy).not.toHaveBeenCalled();
    expect(toast.info).not.toHaveBeenCalled();
  });

  it('archiveBand() calls API, toasts, and reloads when confirmed', async () => {
    spyOn(component, 'load').and.returnValue(Promise.resolve());

    const ref = dialog.lastRef;
    const row: TaxBand = { id: 'z', name: 'Z', lowerLimit: 1, upperLimit: 2, ratePercent: 9, isActive: true };

    const run = component.archiveBand(row);
    ref.closeWith(true); // user confirmed
    await run;

    expect(api.archiveBand).toHaveBeenCalledWith('z');
    expect(toast.info).toHaveBeenCalledWith('Band archived.');
    expect(component.load).toHaveBeenCalled();
  });

  it('validateSet() shows info when valid (exactly one open-ended last + contiguous)', () => {
    component.bands.set([
      { id: 'a', name: 'A', lowerLimit: 0, upperLimit: 10_000, ratePercent: 5, isActive: true },
      { id: 'b', name: 'B', lowerLimit: 10_000, upperLimit: null, ratePercent: 10, isActive: true }, // open-ended last
    ]);

    component.validateSet();

    expect(toast.info).toHaveBeenCalledWith('Band set looks valid.');
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('validateSet() shows error when invalid (gap + multiple open-ended)', () => {
    component.bands.set([
      { id: 'a', name: 'A', lowerLimit: 0, upperLimit: 9_000, ratePercent: 5, isActive: true },
      { id: 'b', name: 'B', lowerLimit: 10_000, upperLimit: null, ratePercent: 10, isActive: true }, // gap (9,000 -> 10,000)
      { id: 'c', name: 'C', lowerLimit: 20_000, upperLimit: null, ratePercent: 20, isActive: true }, // second open-ended
    ]);

    component.validateSet();

    expect(toast.error).toHaveBeenCalled(); // message content contains validation issues (gap + open-ended rules)
  });

  it('confirm dialog receives friendly message with band name', async () => {
    const row: TaxBand = { id: 'y', name: 'Monthly Bonus', lowerLimit: 0, upperLimit: 100, ratePercent: 1, isActive: true };

    const pending = component.archiveBand(row);
    const openedCfg = dialog.lastOpenConfig;
    // The dialog data should include the friendly string:
    expect(openedCfg?.data?.message).toContain('Archive "Monthly Bonus"?');
    dialog.lastRef.closeWith(false);
    await pending;
  });
});
