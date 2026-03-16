import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class StorefrontAddressesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveAccountById(accountId: number) {
    return this.prisma.customerAccount.findFirst({
      where: {
        id: accountId,
        active: true,
        customer: {
          active: true,
        },
      },
      include: {
        customer: true,
      },
    });
  }

  listActiveAddressesByCustomerId(customerId: number) {
    return this.prisma.customerAddress.findMany({
      where: {
        customerId,
        active: true,
      },
      orderBy: [{ preferred: 'desc' }, { updatedAt: 'desc' }],
    });
  }

  async createAddress(
    customerId: number,
    data: {
      label?: string | null;
      recipientName?: string | null;
      phone?: string | null;
      address: string;
      reference?: string | null;
      preferred?: boolean;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const activeCount = await tx.customerAddress.count({
        where: {
          customerId,
          active: true,
        },
      });

      const preferred = data.preferred === true || activeCount === 0;
      if (preferred) {
        await tx.customerAddress.updateMany({
          where: {
            customerId,
            active: true,
            preferred: true,
          },
          data: {
            preferred: false,
          },
        });
      }

      return tx.customerAddress.create({
        data: {
          customerId,
          label: data.label ?? null,
          recipientName: data.recipientName ?? null,
          phone: data.phone ?? null,
          address: data.address,
          reference: data.reference ?? null,
          preferred,
          active: true,
        },
      });
    });
  }

  async updateAddress(
    customerId: number,
    addressId: number,
    data: {
      label?: string | null;
      recipientName?: string | null;
      phone?: string | null;
      address?: string;
      reference?: string | null;
    },
  ) {
    const address = await this.prisma.customerAddress.findFirst({
      where: {
        id: addressId,
        customerId,
        active: true,
      },
    });

    if (!address) {
      return null;
    }

    return this.prisma.customerAddress.update({
      where: {
        id: addressId,
      },
      data: {
        ...(data.label !== undefined ? { label: data.label } : {}),
        ...(data.recipientName !== undefined
          ? { recipientName: data.recipientName }
          : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.address !== undefined ? { address: data.address } : {}),
        ...(data.reference !== undefined ? { reference: data.reference } : {}),
      },
    });
  }

  async setPreferredAddress(customerId: number, addressId: number) {
    return this.prisma.$transaction(async (tx) => {
      const address = await tx.customerAddress.findFirst({
        where: {
          id: addressId,
          customerId,
          active: true,
        },
      });

      if (!address) {
        return null;
      }

      await tx.customerAddress.updateMany({
        where: {
          customerId,
          active: true,
          preferred: true,
        },
        data: {
          preferred: false,
        },
      });

      return tx.customerAddress.update({
        where: {
          id: addressId,
        },
        data: {
          preferred: true,
        },
      });
    });
  }

  async deactivateAddress(customerId: number, addressId: number) {
    return this.prisma.$transaction(async (tx) => {
      const address = await tx.customerAddress.findFirst({
        where: {
          id: addressId,
          customerId,
          active: true,
        },
      });

      if (!address) {
        return null;
      }

      const updated = await tx.customerAddress.update({
        where: {
          id: addressId,
        },
        data: {
          active: false,
          preferred: false,
        },
      });

      if (address.preferred) {
        const fallback = await tx.customerAddress.findFirst({
          where: {
            customerId,
            active: true,
          },
          orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
        });

        if (fallback) {
          await tx.customerAddress.update({
            where: {
              id: fallback.id,
            },
            data: {
              preferred: true,
            },
          });
        }
      }

      return updated;
    });
  }
}
