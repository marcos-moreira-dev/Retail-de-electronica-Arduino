import { Request, Response, CookieOptions } from 'express';

export const ADMIN_SESSION_COOKIE = 'admin_session';
export const STOREFRONT_SESSION_COOKIE = 'storefront_session';

/**
 * Define opciones coherentes para cookies de sesion HttpOnly en navegadores, priorizando defensa
 * frente a exfiltracion por JavaScript sin romper los entornos locales que trabajan sobre `http`.
 */
export function buildSessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
}

export function writeAdminSessionCookie(response: Response, accessToken: string): void {
  response.cookie(ADMIN_SESSION_COOKIE, accessToken, buildSessionCookieOptions());
}

export function clearAdminSessionCookie(response: Response): void {
  response.clearCookie(ADMIN_SESSION_COOKIE, buildSessionCookieOptions());
}

export function writeStorefrontSessionCookie(response: Response, accessToken: string): void {
  response.cookie(STOREFRONT_SESSION_COOKIE, accessToken, buildSessionCookieOptions());
}

export function clearStorefrontSessionCookie(response: Response): void {
  response.clearCookie(STOREFRONT_SESSION_COOKIE, buildSessionCookieOptions());
}

/**
 * Permite que Passport lea primero el bearer tradicional y luego la cookie HttpOnly, manteniendo
 * compatibilidad con Swagger/API clients mientras los frontends migran a una sesion mas segura.
 */
export function extractTokenFromCookie(
  request: Request,
  cookieName: string,
): string | null {
  const cookieValue = request.cookies?.[cookieName];
  return typeof cookieValue === 'string' && cookieValue.length > 0
    ? cookieValue
    : null;
}
