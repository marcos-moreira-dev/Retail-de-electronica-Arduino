import { Injectable } from '@nestjs/common';
import { CustomerAuthProvider, Prisma } from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';
import { VerifiedGoogleStorefrontProfile } from './storefront-google-identity.service';

const storefrontCustomerAccountInclude = {
  customer: {
    include: {
      addresses: {
        where: {
          active: true,
        },
        orderBy: [{ preferred: 'desc' }, { updatedAt: 'desc' }],
      },
    },
  },
} satisfies Prisma.CustomerAccountInclude;

@Injectable()
export class StorefrontCustomerAuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveAccountById(id: number) {
    return this.prisma.customerAccount.findFirst({
      where: {
        id,
        active: true,
        customer: {
          active: true,
        },
      },
      include: storefrontCustomerAccountInclude,
    });
  }

  /**
   * Incrementa la version de sesion del comprador para invalidar cualquier JWT emitido antes de
   * este punto sin borrar la cuenta ni afectar la trazabilidad historica del cliente autenticado.
   */
  revokeSession(accountId: number) {
    return this.prisma.customerAccount.updateMany({
      where: {
        id: accountId,
        active: true,
        customer: {
          active: true,
        },
      },
      data: {
        sessionVersion: {
          increment: 1,
        },
      },
    });
  }

  async updateCustomerProfile(
    accountId: number,
    data: {
      fullName?: string;
      phone?: string | null;
      address?: string | null;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const account = await tx.customerAccount.findFirst({
        where: {
          id: accountId,
          active: true,
          customer: {
            active: true,
          },
        },
        include: storefrontCustomerAccountInclude,
      });

      if (!account) {
        return null;
      }

      await tx.customer.update({
        where: {
          id: account.customerId,
        },
        data: {
          ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
          ...(data.phone !== undefined ? { phone: data.phone } : {}),
          ...(data.address !== undefined ? { address: data.address } : {}),
        },
      });

      return tx.customerAccount.findFirst({
        where: {
          id: accountId,
          active: true,
          customer: {
            active: true,
          },
        },
        include: storefrontCustomerAccountInclude,
      });
    });
  }

  async loginWithGoogleProfile(profile: VerifiedGoogleStorefrontProfile) {
    return this.prisma.$transaction(async (tx) => {
      const existingBySubject = await tx.customerAccount.findUnique({
        where: {
          providerSubject: profile.subject,
        },
        include: storefrontCustomerAccountInclude,
      });

      if (existingBySubject) {
        await tx.customer.update({
          where: { id: existingBySubject.customerId },
          data: {
            fullName: profile.name,
            email: profile.email,
            active: true,
          },
        });

        return tx.customerAccount.update({
          where: { id: existingBySubject.id },
          data: {
            email: profile.email,
            emailVerified: profile.emailVerified,
            avatarUrl: profile.avatarUrl,
            active: true,
            lastLoginAt: new Date(),
          },
          include: storefrontCustomerAccountInclude,
        });
      }

      const existingByEmail = await tx.customerAccount.findFirst({
        where: {
          email: profile.email,
        },
        include: storefrontCustomerAccountInclude,
      });

      if (existingByEmail) {
        await tx.customer.update({
          where: { id: existingByEmail.customerId },
          data: {
            fullName: profile.name,
            email: profile.email,
            active: true,
          },
        });

        return tx.customerAccount.update({
          where: { id: existingByEmail.id },
          data: {
            provider: CustomerAuthProvider.GOOGLE,
            providerSubject: profile.subject,
            email: profile.email,
            emailVerified: profile.emailVerified,
            avatarUrl: profile.avatarUrl,
            active: true,
            lastLoginAt: new Date(),
          },
          include: storefrontCustomerAccountInclude,
        });
      }

      let customer =
        (await tx.customer.findFirst({
          where: {
            email: profile.email,
            active: true,
            account: {
              is: null,
            },
          },
        })) ?? null;

      if (customer) {
        customer = await tx.customer.update({
          where: { id: customer.id },
          data: {
            fullName: profile.name,
            email: profile.email,
          },
        });
      } else {
        customer = await tx.customer.create({
          data: {
            fullName: profile.name,
            email: profile.email,
            active: true,
          },
        });
      }

      return tx.customerAccount.create({
        data: {
          customerId: customer.id,
          provider: CustomerAuthProvider.GOOGLE,
          providerSubject: profile.subject,
          email: profile.email,
          emailVerified: profile.emailVerified,
          avatarUrl: profile.avatarUrl,
          active: true,
          lastLoginAt: new Date(),
        },
        include: storefrontCustomerAccountInclude,
      });
    });
  }
}
