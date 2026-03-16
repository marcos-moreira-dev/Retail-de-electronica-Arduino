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
import { CreateSupplierDto } from '../api/dto/create-supplier.dto';
import { UpdateSupplierDto } from '../api/dto/update-supplier.dto';
import { SuppliersRepository } from '../infrastructure/suppliers.repository';

const SUPPLIER_SORT_FIELDS = [
  'id',
  'name',
  'active',
  'createdAt',
] as const;

type SupplierSortField = (typeof SUPPLIER_SORT_FIELDS)[number];

const SUPPLIER_SORTS: Record<
  SupplierSortField,
  (direction: SortDirection) => Prisma.SupplierOrderByWithRelationInput
> = {
  id: (direction) => ({ id: direction }),
  name: (direction) => ({ name: direction }),
  active: (direction) => ({ active: direction }),
  createdAt: (direction) => ({ createdAt: direction }),
};

@Injectable()
export class SuppliersService {
  constructor(private readonly suppliersRepository: SuppliersRepository) {}

  async findAll(params: {
    search?: string;
    page?: number;
    limit?: number;
    sort?: string;
    order?: string;
  }): Promise<PaginatedList<any>> {
    const { page, limit } = normalizePagination(params);
    const search = params.search?.trim();
    const sort = resolveSortQueryParams({
      sort: params.sort,
      order: params.order,
      allowedFields: SUPPLIER_SORT_FIELDS,
      fallback: {
        field: 'name',
        direction: 'asc',
      },
    });

    const where: Prisma.SupplierWhereInput = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { address: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    const totalItems = await this.suppliersRepository.count(where);
    const items = await this.suppliersRepository.findMany(
      where,
      page,
      limit,
      SUPPLIER_SORTS[sort.field](sort.direction),
    );

    return {
      items,
      ...buildPaginationMeta(page, limit, totalItems),
    };
  }

  async findOne(id: number) {
    const supplier = await this.suppliersRepository.findById(id);
    if (!supplier) throw new NotFoundException(`Supplier not found: ${id}`);
    return supplier;
  }

  async create(dto: CreateSupplierDto) {
    const name = dto.name.trim();

    try {
      return await this.suppliersRepository.create({
        name,
        phone: dto.phone?.trim() || null,
        email: dto.email?.trim() || null,
        address: dto.address?.trim() || null,
      });
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException('Supplier unique constraint violation');
      }
      throw e;
    }
  }

  async update(id: number, dto: UpdateSupplierDto) {
    const existing = await this.suppliersRepository.findById(id);
    if (!existing) throw new NotFoundException(`Supplier not found: ${id}`);

    const nextName = dto.name?.trim();
    if (nextName !== undefined && nextName.length === 0) {
      throw new BadRequestException('name cannot be empty');
    }

    try {
      return await this.suppliersRepository.update(id, {
        name: nextName ?? undefined,
        phone: dto.phone !== undefined ? dto.phone?.trim() || null : undefined,
        email: dto.email !== undefined ? dto.email?.trim() || null : undefined,
        address:
          dto.address !== undefined ? dto.address?.trim() || null : undefined,
      });
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException('Supplier unique constraint violation');
      }
      throw e;
    }
  }

  async setActive(id: number, active: boolean) {
    const existing = await this.suppliersRepository.findById(id);
    if (!existing) throw new NotFoundException(`Supplier not found: ${id}`);

    return this.suppliersRepository.update(id, { active });
  }
}
