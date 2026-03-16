import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { StorefrontSessionService } from './storefront-session.service';
import { createStorefrontLoginRedirectUrlTree } from './storefront-auth.utils';

/**
 * Adjunta el bearer del comprador y reubica al usuario en `cuenta` cuando el backend responde
 * `401`, dejando un `returnUrl` seguro para reintentar el flujo tras volver a autenticarse.
 */
export const storefrontAuthInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(StorefrontSessionService);
  const router = inject(Router);
  const accessToken = session.accessToken();

  const authorizedRequest = !accessToken || request.headers.has('Authorization')
    ? request
    : request.clone({
        setHeaders: {
          Authorization: `Bearer ${accessToken}`
        }
      });

  return next(authorizedRequest).pipe(
    catchError((error: unknown) => {
      if (
        (accessToken || session.isAuthenticated()) &&
        error instanceof HttpErrorResponse &&
        error.status === 401
      ) {
        session.logout();
        void router.navigateByUrl(createStorefrontLoginRedirectUrlTree(router, router.url));
      }
      return throwError(() => error);
    })
  );
};
