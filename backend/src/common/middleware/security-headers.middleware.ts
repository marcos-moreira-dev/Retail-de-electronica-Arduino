import { NextFunction, Request, Response } from 'express';

type SecurityHeadersConfig = {
  referrerPolicy?: string;
  permissionsPolicy?: string;
  hstsEnabled?: boolean;
  hstsMaxAgeSeconds?: number;
  hstsIncludeSubdomains?: boolean;
};

function isHttps(request: Request): boolean {
  if (request.secure) {
    return true;
  }

  const forwardedProto = request.headers['x-forwarded-proto'];
  return forwardedProto === 'https';
}

export function createSecurityHeadersMiddleware(config: SecurityHeadersConfig) {
  return (request: Request, response: Response, next: NextFunction): void => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader(
      'Referrer-Policy',
      config.referrerPolicy || 'no-referrer',
    );
    response.setHeader(
      'Permissions-Policy',
      config.permissionsPolicy ||
        'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    );

    if (config.hstsEnabled && isHttps(request)) {
      const includeSubdomains =
        config.hstsIncludeSubdomains === false ? '' : '; includeSubDomains';
      const maxAge = config.hstsMaxAgeSeconds ?? 31536000;

      response.setHeader(
        'Strict-Transport-Security',
        `max-age=${maxAge}${includeSubdomains}`,
      );
    }

    next();
  };
}
