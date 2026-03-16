import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { getRequiredConfig } from '../../config/config.util';

import { StorefrontController } from './api/storefront.controller';
import { StorefrontAuthController } from './api/storefront-auth.controller';
import { StorefrontAddressesController } from './api/storefront-addresses.controller';
import { StorefrontCartController } from './api/storefront-cart.controller';
import { StorefrontCheckoutController } from './api/storefront-checkout.controller';
import { StorefrontOrdersController } from './api/storefront-orders.controller';
import { StorefrontAddressesService } from './application/storefront-addresses.service';
import { StorefrontCustomerAuthService } from './application/storefront-customer-auth.service';
import { StorefrontCartService } from './application/storefront-cart.service';
import { StorefrontService } from './application/storefront.service';
import { StorefrontCheckoutService } from './application/storefront-checkout.service';
import { StorefrontOrderService } from './application/storefront-order.service';
import { StorefrontAddressesRepository } from './infrastructure/storefront-addresses.repository';
import { StorefrontRepository } from './infrastructure/storefront.repository';
import { StorefrontCustomerAuthRepository } from './infrastructure/storefront-customer-auth.repository';
import { StorefrontCartRepository } from './infrastructure/storefront-cart.repository';
import { StorefrontCheckoutRepository } from './infrastructure/storefront-checkout.repository';
import { StorefrontOrderRepository } from './infrastructure/storefront-order.repository';
import { StorefrontGoogleIdentityService } from './infrastructure/storefront-google-identity.service';
import { StorefrontOrderRenderer } from './infrastructure/storefront-order-renderer';
import { StorefrontSimulationStore } from './infrastructure/storefront-simulation.store';
import { StorefrontSimulationRenderer } from './infrastructure/storefront-simulation-renderer';
import { StorefrontCustomerJwtStrategy } from './strategies/storefront-customer-jwt.strategy';

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: getRequiredConfig(configService, 'customerAuth.jwtSecret'),
        signOptions: {
          expiresIn: getRequiredConfig(
            configService,
            'customerAuth.jwtExpiresIn',
          ) as any,
        },
      }),
    }),
  ],
  controllers: [
    StorefrontController,
    StorefrontAuthController,
    StorefrontAddressesController,
    StorefrontCartController,
    StorefrontCheckoutController,
    StorefrontOrdersController,
  ],
  providers: [
    StorefrontService,
    StorefrontAddressesService,
    StorefrontCustomerAuthService,
    StorefrontCartService,
    StorefrontCheckoutService,
    StorefrontOrderService,
    StorefrontRepository,
    StorefrontAddressesRepository,
    StorefrontCustomerAuthRepository,
    StorefrontCartRepository,
    StorefrontCheckoutRepository,
    StorefrontOrderRepository,
    StorefrontGoogleIdentityService,
    StorefrontOrderRenderer,
    StorefrontSimulationStore,
    StorefrontSimulationRenderer,
    StorefrontCustomerJwtStrategy,
  ],
})
export class StorefrontModule {}
