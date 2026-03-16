import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import {
  ADMIN_SESSION_COOKIE,
  extractTokenFromCookie,
} from '../../common/auth/auth-session-cookie.util';
import { getRequiredConfig } from '../../config/config.util';
import { PrismaService } from '../../prisma/prisma.service';

type JwtPayload = {
  sub: number;
  role: string;
  tokenType: 'admin-user';
  sessionVersion: number;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        (request) => extractTokenFromCookie(request as any, ADMIN_SESSION_COOKIE),
      ]),
      ignoreExpiration: false,
      secretOrKey: getRequiredConfig(config, 'JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload) {
    const userId = payload?.sub;
    if (!userId || payload.tokenType !== 'admin-user') {
      throw new UnauthorizedException('Invalid token');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: { select: { name: true } },
        name: true,
        username: true,
        active: true,
        sessionVersion: true,
      },
    });

    if (!user || !user.active) {
      throw new UnauthorizedException('User not found or inactive');
    }

    if (user.sessionVersion !== payload.sessionVersion) {
      throw new UnauthorizedException('Session revoked');
    }

    // Esto se pega en req.user
    return {
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role.name,
    };
  }
}
