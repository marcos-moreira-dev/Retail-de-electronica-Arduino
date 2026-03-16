import { Router, UrlTree } from '@angular/router';

const ADMIN_DEFAULT_POST_LOGIN_URL = '/dashboard';

export function normalizeAdminReturnUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }

  const trimmed = url.trim();

  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/login')) {
    return null;
  }

  return trimmed;
}

export function resolveAdminPostLoginUrl(url: string | null | undefined): string {
  return normalizeAdminReturnUrl(url) ?? ADMIN_DEFAULT_POST_LOGIN_URL;
}

export function createAdminLoginRedirectUrlTree(
  router: Router,
  returnUrl: string | null | undefined
): UrlTree {
  const normalizedReturnUrl = normalizeAdminReturnUrl(returnUrl);

  return router.createUrlTree(
    ['/login'],
    normalizedReturnUrl
      ? {
          queryParams: {
            returnUrl: normalizedReturnUrl
          }
        }
      : undefined
  );
}

export function createAdminPostLoginRedirectUrlTree(
  router: Router,
  returnUrl: string | null | undefined
): UrlTree {
  return router.parseUrl(resolveAdminPostLoginUrl(returnUrl));
}
