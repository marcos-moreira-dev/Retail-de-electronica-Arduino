import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { AuthLoginRateLimitService } from './auth-login-rate-limit.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly loginRateLimit: AuthLoginRateLimitService,
  ) {}

  async login(dto: LoginDto, context?: { ip?: string | null }) {
    const username = dto.username.trim().toLowerCase();
    const attemptKey = this.loginRateLimit.buildAttemptKey({
      username,
      ip: context?.ip,
    });
    this.loginRateLimit.assertCanAttempt(attemptKey);

    const user = await this.prisma.user.findUnique({
      where: { username },
      include: { role: true },
    });

    if (!user || !user.active) {
      this.loginRateLimit.registerFailure(attemptKey);
      throw new UnauthorizedException('Usuario o contrasena incorrectos.');
    }

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) {
      this.loginRateLimit.registerFailure(attemptKey);
      throw new UnauthorizedException('Usuario o contrasena incorrectos.');
    }

    this.loginRateLimit.registerSuccess(attemptKey);

    const payload = {
      sub: user.id,
      role: user.role.name,
      tokenType: 'admin-user' as const,
      sessionVersion: user.sessionVersion,
    };

    const accessToken = await this.jwt.signAsync(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role.name,
        active: user.active,
      },
    };
  }

  async getMe(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        roleId: true,
        role: true,
        name: true,
        username: true,
        active: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user || !user.active) {
      throw new UnauthorizedException('User not found or inactive');
    }

    return user;
  }

  /**
   * Revoca la sesion administrativa actual incrementando la version de sesion persistida para que
   * cualquier JWT emitido antes de este punto deje de ser aceptado por la estrategia Passport.
   */
  async logout(userId: number) {
    const updated = await this.prisma.user.updateMany({
      where: {
        id: userId,
        active: true,
      },
      data: {
        sessionVersion: {
          increment: 1,
        },
      },
    });

    if (updated.count !== 1) {
      throw new UnauthorizedException('User not found or inactive');
    }

    return {
      revoked: true,
    };
  }
}
