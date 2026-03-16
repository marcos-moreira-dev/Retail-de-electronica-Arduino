function splitCsv(value: string | undefined, fallback: string[]): string[] {
  if (!value || value.trim().length === 0) {
    return fallback;
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function asBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) {
    return fallback;
  }

  return value.trim().toLowerCase() === 'true';
}

function asInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export default () => ({
  env: process.env.NODE_ENV || 'development',

  port: Number(process.env.PORT || 3000),

  apiPrefix: process.env.API_PREFIX || '/api/v1',

  jwt: {
    secret: process.env.JWT_SECRET || '',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
    loginRateLimit: {
      enabled: asBoolean(process.env.AUTH_LOGIN_RATE_LIMIT_ENABLED, true),
      maxAttempts: asInt(process.env.AUTH_LOGIN_MAX_ATTEMPTS, 5),
      windowMs: asInt(process.env.AUTH_LOGIN_WINDOW_MS, 900000),
      blockMs: asInt(process.env.AUTH_LOGIN_BLOCK_MS, 900000),
    },
  },

  customerAuth: {
    jwtSecret: process.env.STOREFRONT_CUSTOMER_JWT_SECRET || '',
    jwtExpiresIn: process.env.STOREFRONT_CUSTOMER_JWT_EXPIRES_IN || '30d',
    googleClientId: process.env.STOREFRONT_GOOGLE_CLIENT_ID || '',
  },

  database: {
    url: process.env.DATABASE_URL || '',
  },

  security: {
    cors: {
      enabled: asBoolean(process.env.CORS_ENABLED, true),
      allowedOrigins: splitCsv(process.env.CORS_ALLOWED_ORIGINS, []),
      allowedMethods: splitCsv(process.env.CORS_ALLOWED_METHODS, [
        'GET',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'OPTIONS',
      ]),
      allowedHeaders: splitCsv(process.env.CORS_ALLOWED_HEADERS, [
        'Authorization',
        'Content-Type',
        'Accept',
        'X-Request-Id',
      ]),
      exposedHeaders: splitCsv(process.env.CORS_EXPOSED_HEADERS, [
        'X-Request-Id',
        'Content-Disposition',
      ]),
      allowCredentials: asBoolean(process.env.CORS_ALLOW_CREDENTIALS, false),
      maxAgeSeconds: asInt(process.env.CORS_MAX_AGE_SECONDS, 1800),
    },
    headers: {
      referrerPolicy: process.env.SECURITY_REFERRER_POLICY || 'no-referrer',
      permissionsPolicy:
        process.env.SECURITY_PERMISSIONS_POLICY ||
        'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
      hstsEnabled: asBoolean(process.env.SECURITY_HSTS_ENABLED, false),
      hstsMaxAgeSeconds: asInt(process.env.SECURITY_HSTS_MAX_AGE_SECONDS, 31536000),
      hstsIncludeSubdomains: asBoolean(
        process.env.SECURITY_HSTS_INCLUDE_SUBDOMAINS,
        true,
      ),
    },
    csrf: {
      originCheckEnabled: asBoolean(process.env.CSRF_ORIGIN_CHECK_ENABLED, true),
      allowedOrigins: splitCsv(
        process.env.CSRF_ALLOWED_ORIGINS,
        splitCsv(process.env.CORS_ALLOWED_ORIGINS, []),
      ),
    },
  },
});
