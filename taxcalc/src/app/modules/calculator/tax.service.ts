import { Injectable, inject } from '@angular/core';
import { ApiClient } from '../../core/http/api-client';
import { Observable } from 'rxjs';
import { Payload } from '../../shared/models/response';

export interface CalculateTaxRequest {
  grossAnnualSalary: number;
}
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

@Injectable({ providedIn: 'root' })
export class TaxService {
  private api = inject(ApiClient);

  calculate(req: CalculateTaxRequest): Observable<Payload<CalculateTaxResponse>> {
    return this.api.post<Payload<CalculateTaxResponse>>('tax/calculate', req);
  }
}
