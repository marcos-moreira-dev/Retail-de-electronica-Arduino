import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AdminSessionService } from './admin-session.service';
import { createAdminLoginRedirectUrlTree } from './admin-auth-navigation';

/**
 * Adjunta el bearer token y reacciona a `401` para vaciar la sesion local antes de redirigir al
 * login, preservando el `returnUrl` cuando la expiracion ocurre durante una ruta protegida.
 */
export const adminAuthInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(AdminSessionService);
  const router = inject(Router);
  const accessToken = session.accessToken();

  const authorizedRequest = accessToken
    ? request.clone({
        setHeaders: {
          Authorization: `Bearer ${accessToken}`
        }
      })
    : request;

  return next(authorizedRequest).pipe(
    catchError((error: unknown) => {
      if (
        (accessToken || session.isAuthenticated()) &&
        error instanceof HttpErrorResponse &&
        error.status === 401
      ) {
        session.logout();
        void router.navigateByUrl(createAdminLoginRedirectUrlTree(router, router.url));
      }
      return throwError(() => error);
    })
  );
};
