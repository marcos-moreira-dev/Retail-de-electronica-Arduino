import { Injectable, NotFoundException } from '@nestjs/common';

import { CreateStorefrontAddressDto } from '../api/dto/create-storefront-address.dto';
import { UpdateStorefrontAddressDto } from '../api/dto/update-storefront-address.dto';
import { StorefrontAddressesRepository } from '../infrastructure/storefront-addresses.repository';

@Injectable()
export class StorefrontAddressesService {
  constructor(
    private readonly storefrontAddressesRepository: StorefrontAddressesRepository,
  ) {}

  private mapAddress(address: {
    id: number;
    label: string | null;
    recipientName: string | null;
    phone: string | null;
    address: string;
    reference: string | null;
    preferred: boolean;
    active: boolean;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: address.id,
      label: address.label,
      recipientName: address.recipientName,
      phone: address.phone,
      address: address.address,
      reference: address.reference,
      preferred: address.preferred,
      active: address.active,
      createdAt: address.createdAt.toISOString(),
      updatedAt: address.updatedAt.toISOString(),
    };
  }

  private async resolveCustomerId(accountId: number) {
    const account =
      await this.storefrontAddressesRepository.findActiveAccountById(accountId);

    if (!account) {
      throw new NotFoundException(
        `Storefront customer account not found: ${accountId}`,
      );
    }

    return account.customerId;
  }

  async listMyAddresses(accountId: number) {
    const customerId = await this.resolveCustomerId(accountId);
    const addresses =
      await this.storefrontAddressesRepository.listActiveAddressesByCustomerId(
        customerId,
      );
    return addresses.map((address) => this.mapAddress(address));
  }

  async createMyAddress(accountId: number, dto: CreateStorefrontAddressDto) {
    const customerId = await this.resolveCustomerId(accountId);
    const address = await this.storefrontAddressesRepository.createAddress(
      customerId,
      {
        label: dto.label?.trim() || null,
        recipientName: dto.recipientName?.trim() || null,
        phone: dto.phone?.trim() || null,
        address: dto.address.trim(),
        reference: dto.reference?.trim() || null,
        preferred: dto.preferred,
      },
    );

    return this.mapAddress(address);
  }

  async updateMyAddress(
    accountId: number,
    addressId: number,
    dto: UpdateStorefrontAddressDto,
  ) {
    const customerId = await this.resolveCustomerId(accountId);
    const address = await this.storefrontAddressesRepository.updateAddress(
      customerId,
      addressId,
      {
        ...(dto.label !== undefined ? { label: dto.label.trim() || null } : {}),
        ...(dto.recipientName !== undefined
          ? { recipientName: dto.recipientName.trim() || null }
          : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() || null } : {}),
        ...(dto.address !== undefined ? { address: dto.address.trim() } : {}),
        ...(dto.reference !== undefined
          ? { reference: dto.reference.trim() || null }
          : {}),
      },
    );

    if (!address) {
      throw new NotFoundException(
        `Storefront customer address not found: ${addressId}`,
      );
    }

    return this.mapAddress(address);
  }

  async setPreferredAddress(accountId: number, addressId: number) {
    const customerId = await this.resolveCustomerId(accountId);
    const address = await this.storefrontAddressesRepository.setPreferredAddress(
      customerId,
      addressId,
    );

    if (!address) {
      throw new NotFoundException(
        `Storefront customer address not found: ${addressId}`,
      );
    }

    return this.mapAddress(address);
  }

  async deleteMyAddress(accountId: number, addressId: number) {
    const customerId = await this.resolveCustomerId(accountId);
    const address = await this.storefrontAddressesRepository.deactivateAddress(
      customerId,
      addressId,
    );

    if (!address) {
      throw new NotFoundException(
        `Storefront customer address not found: ${addressId}`,
      );
    }

    return this.mapAddress(address);
  }
}
