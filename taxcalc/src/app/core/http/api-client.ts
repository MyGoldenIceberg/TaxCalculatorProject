import { HttpClient, HttpContext, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl.replace(/\/+$/, '');

  private url(path: string) {
    return `${this.base}/${path.replace(/^\/+/, '')}`;
  }

  get<T>(path: string, opts: {
    params?: HttpParams | { [param: string]: string | number | boolean | readonly (string | number | boolean)[] },
    headers?: HttpHeaders | { [header: string]: string | string[] },
    context?: HttpContext
  } = {}) {
    return this.http.get<T>(this.url(path), opts);
  }

  post<T>(path: string, body: unknown, opts: { headers?: HttpHeaders | { [k: string]: string | string[] }, context?: HttpContext } = {}) {
    return this.http.post<T>(this.url(path), body, opts);
  }

  put<T>(path: string, body: unknown, opts: { headers?: HttpHeaders | { [k: string]: string | string[] }, context?: HttpContext } = {}) {
    return this.http.put<T>(this.url(path), body, opts);
  }

  delete<T>(path: string, opts: { headers?: HttpHeaders | { [k: string]: string | string[] }, context?: HttpContext } = {}) {
    return this.http.delete<T>(this.url(path), opts);
  }
}
