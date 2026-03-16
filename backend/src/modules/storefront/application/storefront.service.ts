import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  normalizePageLimit,
  PaginationResult,
} from '../../shared/application/pagination.util';
import { buildStockMap } from '../../shared/application/stock-balance.util';
import { StorefrontRepository } from '../infrastructure/storefront.repository';

type AvailabilityStatus = 'OUT_OF_STOCK' | 'LOW_STOCK' | 'IN_STOCK';

type PublicSku = {
  id: number;
  skuCode: string;
  brand: string | null;
  version: string | null;
  isOriginal: boolean;
  voltage: string | null;
  referencePrice: string | null;
  availabilityStatus: AvailabilityStatus;
  canPurchase: boolean;
};

@Injectable()
export class StorefrontService {
  constructor(private readonly storefrontRepository: StorefrontRepository) {}

  async listCategories() {
    const categories = await this.storefrontRepository.findPublishedCategories();

    return categories.map((category) => ({
      id: category.id,
      name: category.name,
      description: category.description ?? null,
      productCount: category.products.length,
    }));
  }

  async listProducts(params: {
    search?: string;
    categoryId?: number;
    page?: number;
    limit?: number;
  }): Promise<
    PaginationResult<{
      id: number;
      name: string;
      description: string | null;
      category: { id: number; name: string };
      skuCount: number;
      minReferencePrice: string | null;
      maxReferencePrice: string | null;
      hasStock: boolean;
      availabilityStatus: AvailabilityStatus;
    }>
  > {
    const { page, limit } = normalizePageLimit(params.page, params.limit);
    const search = (params.search || '').trim();

    const where: Prisma.ProductWhereInput = {
      active: true,
      published: true,
      category: {
        active: true,
        published: true,
      },
      skus: {
        some: {
          active: true,
          published: true,
        },
      },
      ...(params.categoryId ? { categoryId: params.categoryId } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
              {
                category: {
                  name: { contains: search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    const total = await this.storefrontRepository.countPublishedProducts(where);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const products = await this.storefrontRepository.findPublishedProducts(
      where,
      page,
      limit,
    );

    const skuIds = products.flatMap((product) => product.skus.map((sku) => sku.id));
    const [stockGroups, reservedGroups] =
      skuIds.length > 0
        ? await Promise.all([
            this.storefrontRepository.groupStockBySkuIds(skuIds),
            this.storefrontRepository.groupReservedQuantitiesBySkuIds(skuIds),
          ])
        : [[], []];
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

    const items = products.map((product) => {
      const skuSummaries = product.skus.map((sku) =>
        this.mapPublicSku(
          sku,
          (stockMap.get(sku.id) ?? 0) - (reservedMap.get(sku.id) ?? 0),
        ),
      );
      const priceRange = this.buildPriceRange(product.skus);

      return {
        id: product.id,
        name: product.name,
        description: product.description ?? null,
        category: {
          id: product.category.id,
          name: product.category.name,
        },
        skuCount: skuSummaries.length,
        minReferencePrice: priceRange.minReferencePrice,
        maxReferencePrice: priceRange.maxReferencePrice,
        hasStock: skuSummaries.some((sku) => sku.canPurchase),
        availabilityStatus: this.resolveProductAvailability(skuSummaries),
      };
    });

    return { items, page, limit, total, totalPages };
  }

  async getProductDetail(id: number) {
    const product = await this.storefrontRepository.findPublishedProductById(id);
    if (!product) {
      throw new NotFoundException(`Storefront product not found: ${id}`);
    }

    const skuIds = product.skus.map((sku) => sku.id);
    const [stockGroups, reservedGroups] =
      skuIds.length > 0
        ? await Promise.all([
            this.storefrontRepository.groupStockBySkuIds(skuIds),
            this.storefrontRepository.groupReservedQuantitiesBySkuIds(skuIds),
          ])
        : [[], []];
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

    const skus = product.skus.map((sku) =>
      this.mapPublicSku(
        sku,
        (stockMap.get(sku.id) ?? 0) - (reservedMap.get(sku.id) ?? 0),
      ),
    );
    const priceRange = this.buildPriceRange(product.skus);

    return {
      id: product.id,
      name: product.name,
      description: product.description ?? null,
      category: {
        id: product.category.id,
        name: product.category.name,
        description: product.category.description ?? null,
      },
      skuCount: skus.length,
      minReferencePrice: priceRange.minReferencePrice,
      maxReferencePrice: priceRange.maxReferencePrice,
      hasStock: skus.some((sku) => sku.canPurchase),
      availabilityStatus: this.resolveProductAvailability(skus),
      skus,
    };
  }

  private mapPublicSku(
    sku: {
      id: number;
      skuCode: string;
      brand: string | null;
      version: string | null;
      isOriginal: boolean;
      voltage: string | null;
      referencePrice: Prisma.Decimal | null;
      minStock: number;
    },
    stock: number,
  ): PublicSku {
    const availabilityStatus = this.resolveAvailabilityStatus(stock, sku.minStock);

    return {
      id: sku.id,
      skuCode: sku.skuCode,
      brand: sku.brand ?? null,
      version: sku.version ?? null,
      isOriginal: sku.isOriginal,
      voltage: sku.voltage ?? null,
      referencePrice: sku.referencePrice ? String(sku.referencePrice) : null,
      availabilityStatus,
      canPurchase: availabilityStatus !== 'OUT_OF_STOCK',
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

  private resolveProductAvailability(skus: PublicSku[]): AvailabilityStatus {
    if (skus.some((sku) => sku.availabilityStatus === 'IN_STOCK')) {
      return 'IN_STOCK';
    }

    if (skus.some((sku) => sku.availabilityStatus === 'LOW_STOCK')) {
      return 'LOW_STOCK';
    }

    return 'OUT_OF_STOCK';
  }

  private buildPriceRange(
    skus: Array<{ referencePrice: Prisma.Decimal | null }>,
  ): {
    minReferencePrice: string | null;
    maxReferencePrice: string | null;
  } {
    const values = skus
      .map((sku) => sku.referencePrice)
      .filter((value): value is Prisma.Decimal => value !== null)
      .map((value) => Number(value));

    if (values.length === 0) {
      return {
        minReferencePrice: null,
        maxReferencePrice: null,
      };
    }

    return {
      minReferencePrice: String(Math.min(...values)),
      maxReferencePrice: String(Math.max(...values)),
    };
  }
}
