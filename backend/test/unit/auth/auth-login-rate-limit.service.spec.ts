import { ConfigService } from '@nestjs/config';

import { DomainError } from '../../../src/common/errors/domain-errors';
import { AuthLoginRateLimitService } from '../../../src/auth/auth-login-rate-limit.service';

function createConfigService() {
  return {
    get: jest.fn((key: string) => {
      switch (key) {
        case 'jwt.loginRateLimit.enabled':
          return true;
        case 'jwt.loginRateLimit.maxAttempts':
          return 3;
        case 'jwt.loginRateLimit.windowMs':
          return 60000;
        case 'jwt.loginRateLimit.blockMs':
          return 120000;
        default:
          return undefined;
      }
    }),
  } as unknown as ConfigService;
}

describe('AuthLoginRateLimitService', () => {
  it('blocks after repeated failures and resets on success', () => {
    const service = new AuthLoginRateLimitService(createConfigService());
    const key = service.buildAttemptKey({
      username: 'admin',
      ip: '127.0.0.1',
    });

    service.assertCanAttempt(key);
    service.registerFailure(key);
    service.assertCanAttempt(key);
    service.registerFailure(key);
    service.assertCanAttempt(key);
    service.registerFailure(key);

    expect(() => service.assertCanAttempt(key)).toThrow(DomainError);

    service.registerSuccess(key);

    expect(() => service.assertCanAttempt(key)).not.toThrow();
  });
});
