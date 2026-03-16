import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';

import { StorefrontCustomerJwtStrategy } from '../../../../src/modules/storefront/strategies/storefront-customer-jwt.strategy';

describe('StorefrontCustomerJwtStrategy', () => {
  const repository = {
    findActiveAccountById: jest.fn(),
  };

  function createConfigService() {
    return {
      get: jest.fn((key: string) => {
        if (key === 'customerAuth.jwtSecret') {
          return 'storefront-secret-test';
        }

        return undefined;
      }),
    } as unknown as ConfigService;
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('accepts storefront sessions when the persisted session version matches', async () => {
    repository.findActiveAccountById.mockResolvedValue({
      id: 4,
      customerId: 10,
      email: 'cliente@example.com',
      sessionVersion: 2,
      customer: {
        fullName: 'Cliente Demo',
      },
    });
    const strategy = new StorefrontCustomerJwtStrategy(
      createConfigService(),
      repository as any,
    );

    const result = await strategy.validate({
      sub: 4,
      customerId: 10,
      tokenType: 'storefront-customer',
      sessionVersion: 2,
    });

    expect(result).toMatchObject({
      accountId: 4,
      customerId: 10,
      email: 'cliente@example.com',
    });
  });

  it('rejects storefront sessions whose version was revoked', async () => {
    repository.findActiveAccountById.mockResolvedValue({
      id: 4,
      customerId: 10,
      email: 'cliente@example.com',
      sessionVersion: 4,
      customer: {
        fullName: 'Cliente Demo',
      },
    });
    const strategy = new StorefrontCustomerJwtStrategy(
      createConfigService(),
      repository as any,
    );

    await expect(
      strategy.validate({
        sub: 4,
        customerId: 10,
        tokenType: 'storefront-customer',
        sessionVersion: 3,
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
