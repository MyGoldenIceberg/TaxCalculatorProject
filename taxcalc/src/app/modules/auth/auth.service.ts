import { Injectable, computed, inject, signal} from '@angular/core';
import { ApiClient } from '../../core/http/api-client';
import { LoginRequest, AuthTokens, LoginApiResponse } from './auth.models';
import { HttpContext } from '@angular/common/http';
import { SKIP_AUTH, SILENT_ERRORS } from '../../core/http/http-context-tokens';
import { BehaviorSubject } from 'rxjs';
import { TokenStorage } from '../../core/auth/token-storage';
import { Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(ApiClient);
  private storage = inject(TokenStorage);  
  private router = inject(Router);
  private readonly tokenKey = 'access_token';

   isLoggedInSubject = new BehaviorSubject<boolean>(this.hasToken());
  isLoggedIn$ = this.isLoggedInSubject.asObservable();


  async login(req: LoginRequest): Promise<void> {
    const ctx = new HttpContext().set(SKIP_AUTH, true).set(SILENT_ERRORS, true);
    const tokens = await this.api.post<LoginApiResponse>('auth/login', req, { context: ctx }).toPromise();
    if (!tokens?.payload.token) throw new Error('Login failed: no access token');
    this.storage.set({ accessToken: tokens.payload.token, refreshToken: "", expiresAtUtc: tokens.payload.expiresAt });
  }

  logout() {
    this.storage.clear();
    this.router.navigateByUrl('/login');
  }

  private hasToken(): boolean {
    return !!localStorage.getItem(this.tokenKey);
  }

  get accessToken(): string | null { return this.storage.accessToken; }
}


