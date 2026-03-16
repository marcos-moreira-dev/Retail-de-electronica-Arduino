import { NextFunction, Request, Response } from 'express';

import {
  ADMIN_SESSION_COOKIE,
  STOREFRONT_SESSION_COOKIE,
} from '../auth/auth-session-cookie.util';

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Protege mutaciones autenticadas por cookie validando `Origin`/`Referer` contra una lista blanca.
 * Es una defensa CSRF simple y efectiva para esta arquitectura SPA + API sin introducir un token
 * anti-CSRF adicional mientras el sistema siga operando dentro de orígenes conocidos.
 */
export function createCookieSessionOriginGuardMiddleware(options: {
  enabled: boolean;
  allowedOrigins: string[];
}) {
  const allowedOrigins = new Set(
    options.allowedOrigins.map((origin) => origin.trim()).filter((origin) => origin.length > 0),
  );

  return (request: Request, response: Response, next: NextFunction) => {
    if (!options.enabled || allowedOrigins.size === 0) {
      return next();
    }

    if (!UNSAFE_METHODS.has(request.method.toUpperCase())) {
      return next();
    }

    const hasSessionCookie = Boolean(
      request.cookies?.[ADMIN_SESSION_COOKIE] || request.cookies?.[STOREFRONT_SESSION_COOKIE],
    );
    if (!hasSessionCookie) {
      return next();
    }

    const requestOrigin = resolveRequestOrigin(request);
    if (!requestOrigin) {
      return response.status(403).json({
        ok: false,
        errorCode: 'CSRF_ORIGIN_REQUIRED',
        message: 'No pudimos validar esta operacion. Intenta nuevamente desde tu sesion activa.',
        path: request.originalUrl || request.url,
        timestamp: new Date().toISOString(),
      });
    }

    if (!allowedOrigins.has(requestOrigin)) {
      return response.status(403).json({
        ok: false,
        errorCode: 'CSRF_ORIGIN_FORBIDDEN',
        message: 'No pudimos validar esta operacion desde esta sesion. Vuelve a intentarlo.',
        path: request.originalUrl || request.url,
        timestamp: new Date().toISOString(),
      });
    }

    return next();
  };
}

function resolveRequestOrigin(request: Request): string | null {
  const originHeader = request.headers.origin;
  if (typeof originHeader === 'string' && originHeader.trim().length > 0) {
    return originHeader.trim();
  }

  const refererHeader = request.headers.referer;
  if (typeof refererHeader === 'string' && refererHeader.trim().length > 0) {
    try {
      const refererUrl = new URL(refererHeader);
      return refererUrl.origin;
    } catch {
      return null;
    }
  }

  return null;
}
