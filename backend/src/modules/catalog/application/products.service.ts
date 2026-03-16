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
import { CreateProductDto } from '../api/dto/products/create-product.dto';
import { UpdateProductDto } from '../api/dto/products/update-product.dto';
import { ProductsRepository } from '../infrastructure/products.repository';

const PRODUCT_SORT_FIELDS = [
  'id',
  'name',
  'active',
  'published',
  'createdAt',
] as const;

type ProductSortField = (typeof PRODUCT_SORT_FIELDS)[number];

const PRODUCT_SORTS: Record<
  ProductSortField,
  (direction: SortDirection) => Prisma.ProductOrderByWithRelationInput
> = {
  id: (direction) => ({ id: direction }),
  name: (direction) => ({ name: direction }),
  active: (direction) => ({ active: direction }),
  published: (direction) => ({ published: direction }),
  createdAt: (direction) => ({ createdAt: direction }),
};

@Injectable()
export class ProductsService {
  constructor(private readonly productsRepository: ProductsRepository) {}

  private async findActiveCategoryOrThrow(categoryId: number) {
    const category = await this.productsRepository.findCategoryById(categoryId);

    if (!category || !category.active) {
      throw new NotFoundException(`Category not found: ${categoryId}`);
    }

    return category;
  }

  async findAll(params: {
    search?: string;
    categoryId?: number;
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
      allowedFields: PRODUCT_SORT_FIELDS,
      fallback: {
        field: 'name',
        direction: 'asc',
      },
    });

    const where: Prisma.ProductWhereInput = {
      ...(params.categoryId ? { categoryId: params.categoryId } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const totalItems = await this.productsRepository.count(where);
    const items = await this.productsRepository.findMany(
      where,
      skip,
      take,
      PRODUCT_SORTS[sort.field](sort.direction),
    );

    return {
      items,
      ...buildPaginationMeta(page, limit, totalItems),
    };
  }

  async findOne(id: number) {
    const product = await this.productsRepository.findById(id);
    if (!product) {
      throw new NotFoundException(`Product not found: ${id}`);
    }

    return product;
  }

  async create(dto: CreateProductDto) {
    const name = dto.name.trim();
    const category = await this.findActiveCategoryOrThrow(dto.categoryId);

    if (dto.published && !category.published) {
      throw new BadRequestException(
        'Cannot publish a product under an unpublished category',
      );
    }

    try {
      return await this.productsRepository.create({
        categoryId: dto.categoryId,
        name,
        description: dto.description?.trim() || null,
        published: dto.published ?? false,
      });
    } catch (error: any) {
      if (error?.code === 'P2002') {
        throw new ConflictException('Product unique constraint violation');
      }

      throw error;
    }
  }

  async update(id: number, dto: UpdateProductDto) {
    const existing = await this.productsRepository.findRawById(id);
    if (!existing) {
      throw new NotFoundException(`Product not found: ${id}`);
    }

    const nextCategoryId = dto.categoryId ?? existing.categoryId;
    const nextPublished = dto.published ?? existing.published;

    if (dto.categoryId !== undefined || dto.published !== undefined) {
      const category = await this.findActiveCategoryOrThrow(nextCategoryId);

      if (nextPublished && !category.published) {
        throw new BadRequestException(
          'Cannot publish a product under an unpublished category',
        );
      }
    }

    if (nextPublished && !existing.active) {
      throw new BadRequestException('Inactive product cannot be published');
    }

    const nextName = dto.name?.trim();
    if (nextName !== undefined && nextName.length === 0) {
      throw new BadRequestException('Name cannot be empty');
    }

    return this.productsRepository.update(id, {
      categoryId: dto.categoryId ?? undefined,
      name: nextName ?? undefined,
      description:
        dto.description !== undefined ? dto.description?.trim() || null : undefined,
      published: dto.published ?? undefined,
    });
  }

  async setActive(id: number, active: boolean) {
    const product = await this.productsRepository.findRawById(id);
    if (!product) {
      throw new NotFoundException(`Product not found: ${id}`);
    }

    if (!active && product.published) {
      return this.productsRepository.update(id, {
        active,
        published: false,
      });
    }

    return this.productsRepository.update(id, { active });
  }

  async setPublished(id: number, published: boolean) {
    const product = await this.productsRepository.findByIdWithCategory(id);
    if (!product) {
      throw new NotFoundException(`Product not found: ${id}`);
    }

    if (published) {
      if (!product.active) {
        throw new BadRequestException('Inactive product cannot be published');
      }

      if (!product.category.active || !product.category.published) {
        throw new BadRequestException(
          'Product category must be active and published',
        );
      }
    }

    return this.productsRepository.update(id, { published });
  }
}
