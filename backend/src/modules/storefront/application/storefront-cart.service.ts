import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { buildStockMap } from '../../shared/application/stock-balance.util';
import { SetStorefrontCartItemDto } from '../api/dto/set-storefront-cart-item.dto';
import { StorefrontCartRepository } from '../infrastructure/storefront-cart.repository';

type AvailabilityStatus = 'OUT_OF_STOCK' | 'LOW_STOCK' | 'IN_STOCK';

@Injectable()
export class StorefrontCartService {
  constructor(
    private readonly storefrontCartRepository: StorefrontCartRepository,
  ) {}

  async getMyCart(customerAccountId: number) {
    const cart =
      await this.storefrontCartRepository.ensureCartByCustomerAccountId(
        customerAccountId,
      );

    return this.buildCartView(cart);
  }

  async setItem(customerAccountId: number, dto: SetStorefrontCartItemDto) {
    const cart =
      await this.storefrontCartRepository.ensureCartByCustomerAccountId(
        customerAccountId,
      );
    const sku = await this.storefrontCartRepository.findPublishedSkuById(dto.skuId);

    if (!sku) {
      throw new NotFoundException(`Storefront SKU not found: ${dto.skuId}`);
    }

    const [stockGroups, reservedGroups] = await Promise.all([
      this.storefrontCartRepository.groupStockBySkuIds([dto.skuId]),
      this.storefrontCartRepository.groupReservedQuantitiesBySkuIds([dto.skuId]),
    ]);

    const stockMap = buildStockMap(
      stockGroups.map((group) => ({
        skuId: group.skuId,
        type: group.type,
        quantity: group._sum.quantity ?? 0,
      })),
    );
    const reservedMap = new Map(
      reservedGroups.map((group) => [group.skuId, group._sum.quantity ?? 0]),
    );
    const availableStock =
      (stockMap.get(dto.skuId) ?? 0) - (reservedMap.get(dto.skuId) ?? 0);

    if (availableStock < dto.quantity) {
      throw new BadRequestException(
        `Insufficient stock for storefront cart skuId=${dto.skuId}`,
      );
    }

    await this.storefrontCartRepository.upsertItem({
      cartId: cart.id,
      skuId: dto.skuId,
      quantity: dto.quantity,
      unitPriceSnapshot: sku.referencePrice ? Number(sku.referencePrice) : null,
    });

    return this.getMyCart(customerAccountId);
  }

  async removeItem(customerAccountId: number, skuId: number) {
    const cart =
      await this.storefrontCartRepository.ensureCartByCustomerAccountId(
        customerAccountId,
      );
    await this.storefrontCartRepository.deleteItem(cart.id, skuId);
    return this.getMyCart(customerAccountId);
  }

  async clear(customerAccountId: number) {
    const cart =
      await this.storefrontCartRepository.ensureCartByCustomerAccountId(
        customerAccountId,
      );
    await this.storefrontCartRepository.clearCart(cart.id);
    return this.getMyCart(customerAccountId);
  }

  private async buildCartView(cart: Awaited<ReturnType<StorefrontCartRepository['ensureCartByCustomerAccountId']>>) {
    const skuIds = cart.items.map((item) => item.skuId);
    const [stockGroups, reservedGroups] = await Promise.all([
      skuIds.length > 0
        ? this.storefrontCartRepository.groupStockBySkuIds(skuIds)
        : Promise.resolve([]),
      skuIds.length > 0
        ? this.storefrontCartRepository.groupReservedQuantitiesBySkuIds(skuIds)
        : Promise.resolve([]),
    ]);

    const stockMap = buildStockMap(
      stockGroups.map((group) => ({
        skuId: group.skuId,
        type: group.type,
        quantity: group._sum.quantity ?? 0,
      })),
    );
    const reservedMap = new Map(
      reservedGroups.map((group) => [group.skuId, group._sum.quantity ?? 0]),
    );

    const items = cart.items.map((item) => {
      const availableStock =
        (stockMap.get(item.skuId) ?? 0) - (reservedMap.get(item.skuId) ?? 0);
      const availabilityStatus = this.resolveAvailabilityStatus(
        availableStock,
        item.sku.minStock,
      );
      const unitPrice =
        item.unitPriceSnapshot ?? item.sku.referencePrice ?? null;
      const subtotal =
        unitPrice === null
          ? null
          : new Prisma.Decimal(unitPrice).mul(item.quantity);
      const unitPriceValue =
        unitPrice === null ? null : new Prisma.Decimal(unitPrice).toFixed(2);
      const subtotalValue = subtotal === null ? null : subtotal.toFixed(2);

      return {
        skuId: item.skuId,
        skuCode: item.sku.skuCode,
        product: {
          id: item.sku.product.id,
          name: item.sku.product.name,
        },
        brand: item.sku.brand ?? null,
        version: item.sku.version ?? null,
        quantity: item.quantity,
        unitPrice: unitPriceValue,
        subtotal: subtotalValue,
        availabilityStatus,
        canCheckout:
          availabilityStatus !== 'OUT_OF_STOCK' && availableStock >= item.quantity,
      };
    });

    const subtotalValue = items.reduce((sum, item) => {
      return sum + (item.subtotal ? Number(item.subtotal) : 0);
    }, 0);

    return {
      cartId: cart.id,
      items,
      totals: {
        totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
        subtotal: subtotalValue.toFixed(2),
      },
    };
  }

  private resolveAvailabilityStatus(
    stock: number,
    minStock: number,
  ): AvailabilityStatus {
    if (stock <= 0) {
      return 'OUT_OF_STOCK';
    }

    if (stock <= minStock) {
      return 'LOW_STOCK';
    }

    return 'IN_STOCK';
  }
}
