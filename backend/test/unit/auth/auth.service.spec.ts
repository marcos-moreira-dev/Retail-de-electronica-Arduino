import { UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcrypt';

import { AuthService } from '../../../src/auth/auth.service';

describe('AuthService', () => {
  const prisma = {
    user: {
      findUnique: jest.fn(),
      updateMany: jest.fn(),
    },
  };
  const jwt = {
    signAsync: jest.fn(),
  };
  const loginRateLimit = {
    buildAttemptKey: jest.fn(),
    assertCanAttempt: jest.fn(),
    registerFailure: jest.fn(),
    registerSuccess: jest.fn(),
  };

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    loginRateLimit.buildAttemptKey.mockReturnValue('admin|127.0.0.1');
    service = new AuthService(prisma as any, jwt as any, loginRateLimit as any);
  });

  it('emits admin tokens with tokenType and sessionVersion', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 1,
      name: 'Admin Demo',
      username: 'admin',
      passwordHash: await bcrypt.hash('admin123', 4),
      active: true,
      sessionVersion: 3,
      role: { name: 'ADMIN' },
    });
    jwt.signAsync.mockResolvedValue('jwt.admin.token');

    const result = await service.login(
      { username: ' Admin ', password: 'admin123' },
      { ip: '127.0.0.1' },
    );

    expect(jwt.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: 1,
        role: 'ADMIN',
        tokenType: 'admin-user',
        sessionVersion: 3,
      }),
    );
    expect(result.accessToken).toBe('jwt.admin.token');
    expect(loginRateLimit.registerSuccess).toHaveBeenCalledWith('admin|127.0.0.1');
  });

  it('revokes the current session by incrementing the stored session version', async () => {
    prisma.user.updateMany.mockResolvedValue({ count: 1 });

    const result = await service.logout(9);

    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: {
        id: 9,
        active: true,
      },
      data: {
        sessionVersion: {
          increment: 1,
        },
      },
    });
    expect(result).toEqual({ revoked: true });
  });

  it('rejects logout when the user is no longer active', async () => {
    prisma.user.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.logout(9)).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
