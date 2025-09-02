import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { inject } from '@angular/core';


export const authGuard: CanActivateFn = () => {
  const token = localStorage.getItem('tc.access');
  const router = inject(Router);

  if (token) return true;
  router.navigate(['/login']);
  return false;
};