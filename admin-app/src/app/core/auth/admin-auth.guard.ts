import { inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivateChildFn,
  CanActivateFn,
  Router,
  RouterStateSnapshot
} from '@angular/router';

import { AdminRoleName } from '../api/admin-api.models';

import { AdminSessionService } from './admin-session.service';
import {
  createAdminLoginRedirectUrlTree,
  createAdminPostLoginRedirectUrlTree
} from './admin-auth-navigation';

function resolveAdminRoleAccess(
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot
): boolean | ReturnType<Router['createUrlTree']> {
  const session = inject(AdminSessionService);
  const router = inject(Router);
  const allowedRoles = (route.data?.['roles'] as AdminRoleName[] | undefined) || [];

  if (!session.isAuthenticated()) {
    return createAdminLoginRedirectUrlTree(router, state.url);
  }

  if (allowedRoles.length === 0 || session.hasAnyRole(allowedRoles)) {
    return true;
  }

  return router.createUrlTree(['/dashboard']);
}

export const adminAuthGuard: CanActivateFn = (_route, state) => {
  const session = inject(AdminSessionService);
  const router = inject(Router);

  return session.isAuthenticated() ? true : createAdminLoginRedirectUrlTree(router, state.url);
};

export const adminGuestGuard: CanActivateFn = (route) => {
  const session = inject(AdminSessionService);
  const router = inject(Router);

  return session.isAuthenticated()
    ? createAdminPostLoginRedirectUrlTree(router, route.queryParamMap.get('returnUrl'))
    : true;
};

export const adminRoleGuard: CanActivateFn = (route, state) => resolveAdminRoleAccess(route, state);

export const adminRoleChildGuard: CanActivateChildFn = (route, state) =>
  resolveAdminRoleAccess(route, state);
