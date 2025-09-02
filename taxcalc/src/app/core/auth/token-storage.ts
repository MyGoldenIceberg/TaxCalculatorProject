import { Injectable } from '@angular/core';

const K_ACCESS = 'tc.access';
const K_REFRESH = 'tc.refresh';
const K_EXP    = 'tc.expires'; 


@Injectable({ providedIn: 'root' })
export class TokenStorage {
  set(tokens: { accessToken: string; refreshToken?: string | null; expiresAtUtc?: string | null }) {
    console.log('Setting tokens:', tokens.accessToken);
    localStorage.setItem(K_ACCESS, tokens.accessToken);
    if (tokens.refreshToken !== undefined) localStorage.setItem(K_REFRESH, tokens.refreshToken ?? '');
    if (tokens.expiresAtUtc !== undefined) localStorage.setItem(K_EXP, tokens.expiresAtUtc ?? '');
  }
  clear() { localStorage.removeItem(K_ACCESS); localStorage.removeItem(K_REFRESH); localStorage.removeItem(K_EXP); }

  get accessToken(): string | null { return localStorage.getItem(K_ACCESS); }
  get expiresAt(): Date | null { const s = localStorage.getItem(K_EXP); return s ? new Date(s) : null; }

}
