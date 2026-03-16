import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import {
  STOREFRONT_SESSION_COOKIE,
  extractTokenFromCookie,
} from '../../../common/auth/auth-session-cookie.util';
import { getRequiredConfig } from '../../../config/config.util';

import { StorefrontCustomerAuthRepository } from '../infrastructure/storefront-customer-auth.repository';

type StorefrontCustomerJwtPayload = {
  sub: number;
  customerId: number;
  tokenType: 'storefront-customer';
  sessionVersion: number;
};

@Injectable()
export class StorefrontCustomerJwtStrategy extends PassportStrategy(
  Strategy,
  'storefront-customer-jwt',
) {
  constructor(
    configService: ConfigService,
    private readonly storefrontCustomerAuthRepository: StorefrontCustomerAuthRepository,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        ExtractJwt.fromAuthHeaderAsBearerToken(),
        (request) => extractTokenFromCookie(request as any, STOREFRONT_SESSION_COOKIE),
      ]),
      ignoreExpiration: false,
      secretOrKey: getRequiredConfig(configService, 'customerAuth.jwtSecret'),
    });
  }

  async validate(payload: StorefrontCustomerJwtPayload) {
    if (!payload?.sub || payload.tokenType !== 'storefront-customer') {
      throw new UnauthorizedException('Invalid storefront customer token.');
    }

    const account = await this.storefrontCustomerAuthRepository.findActiveAccountById(
      payload.sub,
    );

    if (!account) {
      throw new UnauthorizedException('Storefront customer account not found.');
    }

    if (account.sessionVersion !== payload.sessionVersion) {
      throw new UnauthorizedException('Storefront session revoked.');
    }

    return {
      accountId: account.id,
      customerId: account.customerId,
      email: account.email,
      fullName: account.customer.fullName,
    };
  }
}
