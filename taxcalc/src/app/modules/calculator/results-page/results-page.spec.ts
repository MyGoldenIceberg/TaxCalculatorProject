import { TestBed } from '@angular/core/testing';
import { ResultsPage, CalculateTaxResponse } from './results-page';
import { RouterTestingModule } from '@angular/router/testing';

function sampleResult(): CalculateTaxResponse {
  return {
    grossAnnual: 90000,
    grossMonthly: 7500,
    netAnnual: 77000,
    netMonthly: 6416.67,
    annualTax: 13000,
    monthlyTax: 1083.33,
    breakdown: [
      { bandName: 'Base',   bandLower: 0,      bandUpper: 50000,  ratePercent: 10, bandPortion: 50000, bandTax: 5000 },
      { bandName: 'Middle', bandLower: 50000,  bandUpper: 100000, ratePercent: 20, bandPortion: 40000, bandTax: 8000 },
      { bandName: 'Top',    bandLower: 100000, bandUpper: null,   ratePercent: 30, bandPortion: 0,     bandTax: 0 },
    ],
  };
}

describe('ResultsPage (standalone)', () => {
  // Utilities to control window.history.state used at component construction time
  function setHistoryState(state: any) {
    window.history.replaceState(state, document.title);
  }
  function clearHistoryState() {
    window.history.replaceState(null, document.title);
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResultsPage, RouterTestingModule],
    }).compileComponents();
  });

  afterEach(() => {
    clearHistoryState();
  });

  it('should create and initialize result from history.state', () => {
    const res = sampleResult();
    setHistoryState({ result: res });

    const fixture = TestBed.createComponent(ResultsPage);
    const comp = fixture.componentInstance;

    expect(comp).toBeTruthy();
    expect(comp.result()).toEqual(res);
    expect(comp.displayedColumns).toEqual(['band', 'range', 'rate', 'portion', 'tax']);
  });

  it('should create with null result when no state is provided', () => {
  // no state set
  const fixture = TestBed.createComponent(ResultsPage);
  const comp = fixture.componentInstance;

  expect(comp.result()).toBeUndefined(); // <-- was toBeNull()
});

  it('formatRange should format bounded ranges and open-ended correctly', () => {
    const fixture = TestBed.createComponent(ResultsPage);
    const comp = fixture.componentInstance;

    // £0–£50,000
    expect(comp.formatRange(0, 50000)).toBe('£0–£50,000');
    // £100,000+
    expect(comp.formatRange(100000, null)).toBe('£100,000+');
    expect(comp.formatRange(100000, undefined)).toBe('£100,000+');
  });

  it('exportCsv should generate CSV and trigger download when result exists', async () => {
  // Arrange: put result into history.state BEFORE creating the component
  const res = sampleResult();
  window.history.replaceState({ result: res }, document.title);

  const fixture = TestBed.createComponent(ResultsPage);
  const comp = fixture.componentInstance;

  // capture the blob passed to URL.createObjectURL
  let passedBlob: Blob | null = null;
  const createObjectURLSpy = spyOn(URL, 'createObjectURL').and.callFake((b: any) => {
    passedBlob = b as Blob;
    return 'blob:fake-url';
  });
  const revokeSpy = spyOn(URL, 'revokeObjectURL').and.callThrough();

  // mock <a> element so we can assert .click() was called
  const aMock = {
    href: '',
    download: '',
    click: jasmine.createSpy('click'),
  } as unknown as HTMLAnchorElement;

  const createElementSpy = spyOn(document, 'createElement').and.callFake((tag: string) => {
    if (tag === 'a') return aMock;
    return document.createElement(tag);
  });

  // Act
  comp.exportCsv();

  // Assert sync behavior
  expect(createElementSpy).toHaveBeenCalledWith('a');
  expect(createObjectURLSpy).toHaveBeenCalled();
  expect(aMock.download).toBe('tax-breakdown.csv');
  expect(aMock.click).toHaveBeenCalled();
  expect(revokeSpy).toHaveBeenCalledWith('blob:fake-url');

  // Assert CSV content (async: read the blob text)
  expect(passedBlob).toBeTruthy();
  const text = await passedBlob!.text();

  // header
  expect(text).toContain(`"Band","Range","Rate (%)","Portion","Tax"`);

  // rows
  expect(text).toContain(`"Base","£0–£50,000","10","50000.00","5000.00"`);
  expect(text).toContain(`"Middle","£50,000–£100,000","20","40000.00","8000.00"`);
  expect(text).toContain(`"Top","£100,000+","30","0.00","0.00"`);

  // footer total
  expect(text).toContain(`"","","","Total annual tax","13000.00"`);
});


  it('exportCsv should do nothing when result is null/undefined', () => {
    clearHistoryState();

    const fixture = TestBed.createComponent(ResultsPage);
    const comp = fixture.componentInstance;

    const urlSpy = spyOn(URL, 'createObjectURL');
    const createElementSpy = spyOn(document, 'createElement');

    comp.exportCsv();

    expect(urlSpy).not.toHaveBeenCalled();
    expect(createElementSpy).not.toHaveBeenCalled();
  });
});
