import { Router, UrlTree } from '@angular/router';

export function sanitizeStorefrontReturnUrl(value: string | null | undefined): string | null {
  const normalized = value?.trim();

  if (!normalized) {
    return null;
  }

  if (!normalized.startsWith('/')) {
    return null;
  }

  if (normalized.startsWith('//')) {
    return null;
  }

  return normalized;
}

/**
 * Construye la redireccion segura al punto de entrada del comprador, conservando el destino solo
 * cuando la URL original es interna y puede reintentarse tras renovar la sesion.
 */
export function createStorefrontLoginRedirectUrlTree(
  router: Router,
  returnUrl: string | null | undefined
): UrlTree {
  const normalizedReturnUrl = sanitizeStorefrontReturnUrl(returnUrl);

  return router.createUrlTree(['/cuenta'], {
    queryParams: normalizedReturnUrl
      ? {
          returnUrl: normalizedReturnUrl
        }
      : undefined
  });
}
