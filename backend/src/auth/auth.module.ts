import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';

import { PrismaModule } from '../prisma/prisma.module';
import { getRequiredConfig } from '../config/config.util';
import { AuthController } from './auth.controller';
import { AuthLoginRateLimitService } from './auth-login-rate-limit.service';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    PrismaModule,
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const jwtSecret = getRequiredConfig(config, 'JWT_SECRET');
        const jwtExpiresIn = getRequiredConfig(config, 'JWT_EXPIRES_IN');

        return {
          secret: jwtSecret,
          signOptions: {
            expiresIn: jwtExpiresIn as any,
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthLoginRateLimitService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}
