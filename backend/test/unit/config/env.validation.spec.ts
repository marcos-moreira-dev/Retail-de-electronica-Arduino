import { validateEnv } from '../../../src/config/env.validation';

describe('validateEnv', () => {
  const baseConfig = {
    NODE_ENV: 'test',
    PORT: '3000',
    API_PREFIX: '/api/v1',
    JWT_SECRET: 'super-secret-for-tests',
    JWT_EXPIRES_IN: '8h',
    STOREFRONT_CUSTOMER_JWT_SECRET: 'storefront-secret-for-tests',
    STOREFRONT_CUSTOMER_JWT_EXPIRES_IN: '30d',
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/app?schema=public'
  };

  it('acepta configuracion valida y normaliza enteros', () => {
    const result = validateEnv({
      ...baseConfig,
      AUTH_LOGIN_MAX_ATTEMPTS: '7',
      AUTH_LOGIN_WINDOW_MS: '60000',
      AUTH_LOGIN_BLOCK_MS: '120000'
    });

    expect(result.JWT_SECRET).toBe('super-secret-for-tests');
    expect(result.STOREFRONT_CUSTOMER_JWT_SECRET).toBe('storefront-secret-for-tests');
    expect(result.AUTH_LOGIN_MAX_ATTEMPTS).toBe(7);
    expect(result.AUTH_LOGIN_WINDOW_MS).toBe(60000);
    expect(result.AUTH_LOGIN_BLOCK_MS).toBe(120000);
  });

  it('rechaza el placeholder inseguro del JWT admin', () => {
    expect(() =>
      validateEnv({
        ...baseConfig,
        JWT_SECRET: 'CHANGE_ME_SUPER_SECRET'
      })
    ).toThrow('[ENV] Insecure default value not allowed for JWT_SECRET');
  });

  it('rechaza el placeholder inseguro del JWT storefront', () => {
    expect(() =>
      validateEnv({
        ...baseConfig,
        STOREFRONT_CUSTOMER_JWT_SECRET: 'CHANGE_ME_STOREFRONT_CUSTOMER_SECRET'
      })
    ).toThrow(
      '[ENV] Insecure default value not allowed for STOREFRONT_CUSTOMER_JWT_SECRET'
    );
  });
});
