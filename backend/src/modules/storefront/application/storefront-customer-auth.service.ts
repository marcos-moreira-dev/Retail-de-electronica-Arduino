import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { GoogleStorefrontLoginDto } from '../api/dto/google-storefront-login.dto';
import { UpdateStorefrontProfileDto } from '../api/dto/update-storefront-profile.dto';
import { StorefrontCustomerAuthRepository } from '../infrastructure/storefront-customer-auth.repository';
import { StorefrontGoogleIdentityService } from '../infrastructure/storefront-google-identity.service';

@Injectable()
export class StorefrontCustomerAuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly storefrontGoogleIdentityService: StorefrontGoogleIdentityService,
    private readonly storefrontCustomerAuthRepository: StorefrontCustomerAuthRepository,
  ) {}

  private mapProfile(account: {
    id: number;
    provider: 'GOOGLE';
    email: string;
    emailVerified: boolean;
    avatarUrl: string | null;
    customer: {
      id: number;
      fullName: string;
      email: string | null;
      phone: string | null;
      address: string | null;
      addresses?: Array<{
        id: number;
        phone: string | null;
        address: string;
        reference: string | null;
        preferred: boolean;
      }>;
    };
  }) {
    const preferredAddress =
      account.customer.addresses?.find((address) => address.preferred) ??
      account.customer.addresses?.[0] ??
      null;

    return {
      account: {
        id: account.id,
        provider: account.provider,
        email: account.email,
        emailVerified: account.emailVerified,
        avatarUrl: account.avatarUrl ?? null,
      },
      customer: {
        id: account.customer.id,
        fullName: account.customer.fullName,
        email: account.customer.email ?? null,
        phone: account.customer.phone ?? null,
        address: account.customer.address ?? null,
      },
      checkoutDefaults: {
        contactPhone: preferredAddress?.phone ?? account.customer.phone ?? null,
        contactEmail: account.email,
        shippingAddress:
          preferredAddress?.address ?? account.customer.address ?? null,
        shippingReference: preferredAddress?.reference ?? null,
        preferredAddressId: preferredAddress?.id ?? null,
      },
    };
  }

  async loginWithGoogle(dto: GoogleStorefrontLoginDto) {
    const profile =
      await this.storefrontGoogleIdentityService.verifyIdToken(dto.idToken);
    const account =
      await this.storefrontCustomerAuthRepository.loginWithGoogleProfile(profile);

    const accessToken = await this.jwtService.signAsync({
      sub: account.id,
      customerId: account.customerId,
      tokenType: 'storefront-customer',
      sessionVersion: account.sessionVersion,
    });

    return {
      accessToken,
      ...this.mapProfile(account),
    };
  }

  async getMe(accountId: number) {
    const account =
      await this.storefrontCustomerAuthRepository.findActiveAccountById(accountId);

    if (!account) {
      return null;
    }

    return this.mapProfile(account);
  }

  async updateMe(accountId: number, dto: UpdateStorefrontProfileDto) {
    const account =
      await this.storefrontCustomerAuthRepository.updateCustomerProfile(accountId, {
        ...(dto.fullName !== undefined ? { fullName: dto.fullName.trim() } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() } : {}),
        ...(dto.address !== undefined ? { address: dto.address.trim() } : {}),
      });

    if (!account) {
      return null;
    }

    return this.mapProfile(account);
  }

  /**
   * Revoca la sesion actual del comprador incrementando la version persistida de sesion para que el
   * token emitido antes del logout deje de pasar por la estrategia JWT de storefront.
   */
  async logout(accountId: number) {
    const updated = await this.storefrontCustomerAuthRepository.revokeSession(accountId);

    if (updated.count !== 1) {
      throw new UnauthorizedException('Storefront customer account not found.');
    }

    return {
      revoked: true,
    };
  }
}
