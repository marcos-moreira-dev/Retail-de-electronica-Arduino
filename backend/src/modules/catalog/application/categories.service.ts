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
import { CreateCategoryDto } from '../api/dto/categories/create-category.dto';
import { UpdateCategoryDto } from '../api/dto/categories/update-category.dto';
import { CategoriesRepository } from '../infrastructure/categories.repository';

const CATEGORY_SORT_FIELDS = [
  'id',
  'name',
  'active',
  'published',
  'createdAt',
] as const;

type CategorySortField = (typeof CATEGORY_SORT_FIELDS)[number];

const CATEGORY_SORTS: Record<
  CategorySortField,
  (direction: SortDirection) => Prisma.CategoryOrderByWithRelationInput
> = {
  id: (direction) => ({ id: direction }),
  name: (direction) => ({ name: direction }),
  active: (direction) => ({ active: direction }),
  published: (direction) => ({ published: direction }),
  createdAt: (direction) => ({ createdAt: direction }),
};

@Injectable()
export class CategoriesService {
  constructor(private readonly categoriesRepository: CategoriesRepository) {}

  async findAll(params: {
    search?: string;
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
      allowedFields: CATEGORY_SORT_FIELDS,
      fallback: {
        field: 'name',
        direction: 'asc',
      },
    });

    const where: Prisma.CategoryWhereInput = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        }
        : {};

    const totalItems = await this.categoriesRepository.count(where);
    const items = await this.categoriesRepository.findMany(
      where,
      skip,
      take,
      CATEGORY_SORTS[sort.field](sort.direction),
    );

    return {
      items,
      ...buildPaginationMeta(page, limit, totalItems),
    };
  }

  async findOne(id: number) {
    const category = await this.categoriesRepository.findById(id);
    if (!category) {
      throw new NotFoundException(`Category not found: ${id}`);
    }

    return category;
  }

  async create(dto: CreateCategoryDto) {
    const name = dto.name.trim();

    try {
      return await this.categoriesRepository.create({
        name,
        description: dto.description?.trim() || null,
        published: dto.published ?? false,
      });
    } catch (error: any) {
      if (error?.code === 'P2002') {
        throw new ConflictException(`Category name already exists: ${name}`);
      }

      throw error;
    }
  }

  async update(id: number, dto: UpdateCategoryDto) {
    const existing = await this.categoriesRepository.findById(id);
    if (!existing) {
      throw new NotFoundException(`Category not found: ${id}`);
    }

    const nextName = dto.name?.trim();
    if (nextName !== undefined && nextName.length === 0) {
      throw new BadRequestException('Name cannot be empty');
    }

    try {
      return await this.categoriesRepository.update(id, {
        name: nextName ?? undefined,
        description:
          dto.description !== undefined ? dto.description?.trim() || null : undefined,
        published: dto.published ?? undefined,
      });
    } catch (error: any) {
      if (error?.code === 'P2002' && nextName) {
        throw new ConflictException(`Category name already exists: ${nextName}`);
      }

      throw error;
    }
  }

  async setActive(id: number, active: boolean) {
    const category = await this.categoriesRepository.findById(id);
    if (!category) {
      throw new NotFoundException(`Category not found: ${id}`);
    }

    if (!active && category.published) {
      return this.categoriesRepository.update(id, {
        active,
        published: false,
      });
    }

    return this.categoriesRepository.update(id, { active });
  }

  async setPublished(id: number, published: boolean) {
    const category = await this.categoriesRepository.findById(id);
    if (!category) {
      throw new NotFoundException(`Category not found: ${id}`);
    }

    if (published && !category.active) {
      throw new BadRequestException('Inactive category cannot be published');
    }

    return this.categoriesRepository.update(id, { published });
  }
}
