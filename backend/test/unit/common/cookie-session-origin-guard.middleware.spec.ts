import { createCookieSessionOriginGuardMiddleware } from '../../../src/common/middleware/cookie-session-origin-guard.middleware';

describe('cookieSessionOriginGuardMiddleware', () => {
  it('allows unsafe requests without session cookies', () => {
    const middleware = createCookieSessionOriginGuardMiddleware({
      enabled: true,
      allowedOrigins: ['http://localhost:4200'],
    });
    const next = jest.fn();
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    } as any;

    middleware(
      {
        method: 'POST',
        headers: { origin: 'http://evil.example' },
        cookies: {},
      } as any,
      response,
      next,
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(response.status).not.toHaveBeenCalled();
  });

  it('rejects cookie-authenticated writes from origins outside the allowlist', () => {
    const middleware = createCookieSessionOriginGuardMiddleware({
      enabled: true,
      allowedOrigins: ['http://localhost:4200'],
    });
    const next = jest.fn();
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    } as any;

    middleware(
      {
        method: 'POST',
        headers: { origin: 'http://evil.example' },
        cookies: { admin_session: 'cookie-demo' },
        originalUrl: '/api/v1/orders',
      } as any,
      response,
      next,
    );

    expect(next).not.toHaveBeenCalled();
    expect(response.status).toHaveBeenCalledWith(403);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({ errorCode: 'CSRF_ORIGIN_FORBIDDEN' }),
    );
  });

  it('allows cookie-authenticated writes from allowed origins', () => {
    const middleware = createCookieSessionOriginGuardMiddleware({
      enabled: true,
      allowedOrigins: ['http://localhost:4200'],
    });
    const next = jest.fn();
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    } as any;

    middleware(
      {
        method: 'PATCH',
        headers: { origin: 'http://localhost:4200' },
        cookies: { storefront_session: 'cookie-demo' },
      } as any,
      response,
      next,
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(response.status).not.toHaveBeenCalled();
  });
});
