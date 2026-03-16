import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';

import { JwtStrategy } from '../../../src/auth/strategies/jwt.strategy';

describe('JwtStrategy', () => {
  const prisma = {
    user: {
      findUnique: jest.fn(),
    },
  };

  function createConfigService() {
    return {
      get: jest.fn((key: string) => {
        if (key === 'JWT_SECRET') {
          return 'jwt-secret-test';
        }

        return undefined;
      }),
    } as unknown as ConfigService;
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('accepts active users when the persisted session version matches the token', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 1,
      name: 'Admin Demo',
      username: 'admin',
      active: true,
      sessionVersion: 2,
      role: { name: 'ADMIN' },
    });
    const strategy = new JwtStrategy(createConfigService(), prisma as any);

    const result = await strategy.validate({
      sub: 1,
      role: 'ADMIN',
      tokenType: 'admin-user',
      sessionVersion: 2,
    });

    expect(result).toMatchObject({
      id: 1,
      username: 'admin',
      role: 'ADMIN',
    });
  });

  it('rejects tokens whose session version was revoked', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 1,
      name: 'Admin Demo',
      username: 'admin',
      active: true,
      sessionVersion: 4,
      role: { name: 'ADMIN' },
    });
    const strategy = new JwtStrategy(createConfigService(), prisma as any);

    await expect(
      strategy.validate({
        sub: 1,
        role: 'ADMIN',
        tokenType: 'admin-user',
        sessionVersion: 3,
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
