import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';

import { createStorefrontLoginRedirectUrlTree } from './storefront-auth.utils';
import { StorefrontSessionService } from './storefront-session.service';

function requireAuthenticatedSession(attemptedUrl?: string) {
  const session = inject(StorefrontSessionService);

  if (session.isAuthenticated()) {
    return true;
  }

  const router = inject(Router);
  return createStorefrontLoginRedirectUrlTree(router, attemptedUrl);
}

export const storefrontSessionGuard: CanActivateFn = (_route, state) =>
  requireAuthenticatedSession(state.url);

export const storefrontSessionChildGuard: CanActivateChildFn = (_childRoute, state) =>
  requireAuthenticatedSession(state.url);
