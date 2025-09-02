import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiClient } from '../../core/http/api-client';
import { Payload } from '../../shared/models/response';

export interface TaxBand {
  id: string;
  name: string;
  lowerLimit: number;          // integer
  upperLimit: number | null;   // null => open-ended
  ratePercent: number;         // integer
  isActive: boolean;
}

export interface UpsertTaxBandDto {
  name: string;
  lowerLimit: number;          // integer
  upperLimit?: number | null;  // integer or null
  ratePercent: number;         // integer
  isActive: boolean;
}

export interface UpsertBandSetEntry {
  id?: string | null;            // null => new band
  name: string;
  lowerLimit: number;            // integer
  upperLimit?: number | null;    // integer or null (open-ended)
  ratePercent: number;           // integer
  isActive: boolean;
}
export interface UpsertBandSetDto {
  bands: UpsertBandSetEntry[];
}

@Injectable({ providedIn: 'root' })
export class AdminTaxService {
  private api = inject(ApiClient);
  /** Get active (and/or all) bands, ordered by lowerLimit on the client */
  getBands(): Observable<TaxBand[]> {
    return this.api.get<Payload<TaxBand[]>>('taxbands').pipe(
      map(response => response.payload)
    );
  }

  /** Create a new band */
  createBand(dto: UpsertTaxBandDto): Observable<TaxBand> {
    return this.api.post<TaxBand>('taxbands', dto);
  }

  replaceAll(dto: UpsertBandSetDto): Observable<TaxBand[]> {
    return this.api.put<TaxBand[]>('taxbands/set', dto);
  }

  /** Update an existing band */
  updateBand(id: string, dto: UpsertTaxBandDto): Observable<TaxBand> {
    return this.api.put<TaxBand>(`taxbands/${id}`, dto);
  }

  /** Archive (soft-delete) a band */
  archiveBand(id: string): Observable<void> {
    return this.api.delete<void>(`admin/tax/bands/${id}`);
  }
}
