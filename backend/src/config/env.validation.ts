function mustBeNonEmpty(value: unknown, key: string) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`[ENV] Missing or empty required variable: ${key}`);
  }
  return value.trim();
}

function mustBeSecureSecret(
  value: unknown,
  key: string,
  blockedValues: string[],
) {
  const normalized = mustBeNonEmpty(value, key);

  if (blockedValues.includes(normalized)) {
    throw new Error(
      `[ENV] Insecure default value not allowed for ${key}. Replace the placeholder before running the app.`,
    );
  }

  return normalized;
}

function asInt(value: unknown, key: string, fallback: number) {
  if (value === undefined || value === null || value === '') return fallback;

  const n = Number(value);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n <= 0) {
    throw new Error(`[ENV] Invalid integer for ${key}: ${value}`);
  }
  return n;
}

/**
 * Se usa en ConfigModule.forRoot({ validate })
 * Nest le pasa un objeto con las variables del .env
 */
export function validateEnv(config: Record<string, any>) {
  const NODE_ENV = config.NODE_ENV || 'development';
  const PORT = asInt(config.PORT, 'PORT', 3000);

  const API_PREFIX = (config.API_PREFIX || '/api/v1').toString();

  const JWT_SECRET = mustBeSecureSecret(config.JWT_SECRET, 'JWT_SECRET', [
    'CHANGE_ME_SUPER_SECRET',
  ]);
  const JWT_EXPIRES_IN = mustBeNonEmpty(config.JWT_EXPIRES_IN, 'JWT_EXPIRES_IN');
  const STOREFRONT_CUSTOMER_JWT_SECRET = mustBeSecureSecret(
    config.STOREFRONT_CUSTOMER_JWT_SECRET,
    'STOREFRONT_CUSTOMER_JWT_SECRET',
    ['CHANGE_ME_STOREFRONT_CUSTOMER_SECRET'],
  );
  const STOREFRONT_CUSTOMER_JWT_EXPIRES_IN = mustBeNonEmpty(
    config.STOREFRONT_CUSTOMER_JWT_EXPIRES_IN || '30d',
    'STOREFRONT_CUSTOMER_JWT_EXPIRES_IN',
  );
  const AUTH_LOGIN_MAX_ATTEMPTS = asInt(
    config.AUTH_LOGIN_MAX_ATTEMPTS,
    'AUTH_LOGIN_MAX_ATTEMPTS',
    5,
  );
  const AUTH_LOGIN_WINDOW_MS = asInt(
    config.AUTH_LOGIN_WINDOW_MS,
    'AUTH_LOGIN_WINDOW_MS',
    900000,
  );
  const AUTH_LOGIN_BLOCK_MS = asInt(
    config.AUTH_LOGIN_BLOCK_MS,
    'AUTH_LOGIN_BLOCK_MS',
    900000,
  );

  const DATABASE_URL = mustBeNonEmpty(config.DATABASE_URL, 'DATABASE_URL');

  return {
    ...config,
    NODE_ENV,
    PORT,
    API_PREFIX,
    JWT_SECRET,
    JWT_EXPIRES_IN,
    STOREFRONT_CUSTOMER_JWT_SECRET,
    STOREFRONT_CUSTOMER_JWT_EXPIRES_IN,
    AUTH_LOGIN_MAX_ATTEMPTS,
    AUTH_LOGIN_WINDOW_MS,
    AUTH_LOGIN_BLOCK_MS,
    DATABASE_URL,
  };
}
