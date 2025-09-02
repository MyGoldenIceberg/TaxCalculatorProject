import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../../modules/auth/auth.service';
import { SKIP_AUTH } from '../http/http-context-tokens';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  // Skip if requested or if no token
  if (req.context.get(SKIP_AUTH) || !auth.accessToken) {
    return next(req);
  }

  // Optionally skip attaching if token looks expired; you may inject refresh flow here
  let modified = req;
  modified = req.clone({
    setHeaders: { Authorization: `Bearer ${auth.accessToken}` }
  });

  return next(modified);
};
