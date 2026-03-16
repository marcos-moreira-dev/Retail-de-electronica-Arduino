import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import {
  buildPaginationMeta,
  normalizePagination,
  PaginatedList,
} from '../../../common/utils/pagination';
import {
  resolveSortQueryParams,
  SortDirection,
} from '../../../common/utils/sort-query';
import { CreateSkuDto } from '../api/dto/skus/create-sku.dto';
import { UpdateSkuDto } from '../api/dto/skus/update-sku.dto';
import { SkusRepository } from '../infrastructure/skus.repository';

const SKU_SORT_FIELDS = [
  'id',
  'skuCode',
  'active',
  'published',
  'referencePrice',
  'minStock',
  'createdAt',
] as const;

type SkuSortField = (typeof SKU_SORT_FIELDS)[number];

const SKU_SORTS: Record<
  SkuSortField,
  (direction: SortDirection) => Prisma.SkuOrderByWithRelationInput
> = {
  id: (direction) => ({ id: direction }),
  skuCode: (direction) => ({ skuCode: direction }),
  active: (direction) => ({ active: direction }),
  published: (direction) => ({ published: direction }),
  referencePrice: (direction) => ({ referencePrice: direction }),
  minStock: (direction) => ({ minStock: direction }),
  createdAt: (direction) => ({ createdAt: direction }),
};

@Injectable()
export class SkusService {
  constructor(private readonly skusRepository: SkusRepository) {}

  private async findActiveProductOrThrow(productId: number) {
    const product = await this.skusRepository.findProductByIdWithCategory(productId);

    if (!product || !product.active || !product.category.active) {
      throw new NotFoundException(`Product not found: ${productId}`);
    }

    return product;
  }

  async findAll(params: {
    search?: string;
    productId?: number;
    active?: boolean;
    page?: number;
    limit?: number;
    sort?: string;
    order?: string;
  }): Promise<PaginatedList<any>> {
    const { page, limit, skip, take } = normalizePagination(params);
    const search = params.search?.trim();
    const sort = resolveSortQueryParams({
      sort: params.sort,
      order: params.order,
      allowedFields: SKU_SORT_FIELDS,
      fallback: {
        field: 'skuCode',
        direction: 'asc',
      },
    });

    const where: Prisma.SkuWhereInput = {
      ...(params.productId ? { productId: params.productId } : {}),
      ...(params.active !== undefined ? { active: params.active } : {}),
      ...(search
        ? {
            OR: [
              { skuCode: { contains: search, mode: 'insensitive' } },
              { brand: { contains: search, mode: 'insensitive' } },
              { version: { contains: search, mode: 'insensitive' } },
              { voltage: { contains: search, mode: 'insensitive' } },
              { product: { name: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const totalItems = await this.skusRepository.count(where);
    const items = await this.skusRepository.findMany(
      where,
      skip,
      take,
      SKU_SORTS[sort.field](sort.direction),
    );

    return {
      items,
      ...buildPaginationMeta(page, limit, totalItems),
    };
  }

  async findOne(id: number) {
    const sku = await this.skusRepository.findById(id);
    if (!sku) {
      throw new NotFoundException(`SKU not found: ${id}`);
    }

    return sku;
  }

  async create(dto: CreateSkuDto) {
    const skuCode = dto.skuCode.trim();
    const product = await this.findActiveProductOrThrow(dto.productId);

    if (dto.published && (!product.published || !product.category.published)) {
      throw new BadRequestException(
        'Cannot publish a SKU under an unpublished product or category',
      );
    }

    try {
      return await this.skusRepository.create({
        productId: dto.productId,
        skuCode,
        brand: dto.brand?.trim() || null,
        version: dto.version?.trim() || null,
        isOriginal: dto.isOriginal ?? false,
        voltage: dto.voltage?.trim() || null,
        referencePrice:
          dto.referencePrice === undefined
            ? null
            : new Prisma.Decimal(dto.referencePrice),
        minStock: dto.minStock ?? 0,
        published: dto.published ?? false,
      });
    } catch (error: any) {
      if (error?.code === 'P2002') {
        throw new ConflictException(`SKU code already exists: ${skuCode}`);
      }

      throw error;
    }
  }

  async update(id: number, dto: UpdateSkuDto) {
    const existing = await this.skusRepository.findRawById(id);
    if (!existing) {
      throw new NotFoundException(`SKU not found: ${id}`);
    }

    const nextProductId = dto.productId ?? existing.productId;
    const nextPublished = dto.published ?? existing.published;

    if (dto.productId !== undefined || dto.published !== undefined) {
      const product = await this.findActiveProductOrThrow(nextProductId);
      if (nextPublished && (!product.published || !product.category.published)) {
        throw new BadRequestException(
          'Cannot publish a SKU under an unpublished product or category',
        );
      }
    }

    if (nextPublished && !existing.active) {
      throw new BadRequestException('Inactive SKU cannot be published');
    }

    const nextSkuCode = dto.skuCode?.trim();
    if (nextSkuCode !== undefined && nextSkuCode.length === 0) {
      throw new BadRequestException('skuCode cannot be empty');
    }

    try {
      return await this.skusRepository.update(id, {
        productId: dto.productId ?? undefined,
        skuCode: nextSkuCode ?? undefined,
        brand: dto.brand !== undefined ? dto.brand?.trim() || null : undefined,
        version:
          dto.version !== undefined ? dto.version?.trim() || null : undefined,
        isOriginal: dto.isOriginal ?? undefined,
        voltage:
          dto.voltage !== undefined ? dto.voltage?.trim() || null : undefined,
        referencePrice:
          dto.referencePrice === undefined
            ? undefined
            : new Prisma.Decimal(dto.referencePrice),
        minStock: dto.minStock ?? undefined,
        published: dto.published ?? undefined,
      });
    } catch (error: any) {
      if (error?.code === 'P2002' && nextSkuCode) {
        throw new ConflictException(`SKU code already exists: ${nextSkuCode}`);
      }

      throw error;
    }
  }

  async setActive(id: number, active: boolean) {
    const sku = await this.skusRepository.findRawById(id);
    if (!sku) {
      throw new NotFoundException(`SKU not found: ${id}`);
    }

    if (!active && sku.published) {
      return this.skusRepository.update(id, {
        active,
        published: false,
      });
    }

    return this.skusRepository.update(id, { active });
  }

  async setPublished(id: number, published: boolean) {
    const sku = await this.skusRepository.findById(id);
    if (!sku) {
      throw new NotFoundException(`SKU not found: ${id}`);
    }

    if (published) {
      if (!sku.active) {
        throw new BadRequestException('Inactive SKU cannot be published');
      }

      if (
        !sku.product.active ||
        !sku.product.published ||
        !sku.product.category.active ||
        !sku.product.category.published
      ) {
        throw new BadRequestException(
          'SKU product and category must be active and published',
        );
      }
    }

    return this.skusRepository.update(id, { published });
  }
}
