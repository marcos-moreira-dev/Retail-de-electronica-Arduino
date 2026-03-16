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
import { CreateCustomerDto } from '../api/dto/create-customer.dto';
import { UpdateCustomerDto } from '../api/dto/update-customer.dto';
import { CustomersRepository } from '../infrastructure/customers.repository';

const CUSTOMER_SORT_FIELDS = [
  'id',
  'fullName',
  'active',
  'createdAt',
] as const;

type CustomerSortField = (typeof CUSTOMER_SORT_FIELDS)[number];

const CUSTOMER_SORTS: Record<
  CustomerSortField,
  (direction: SortDirection) => Prisma.CustomerOrderByWithRelationInput
> = {
  id: (direction) => ({ id: direction }),
  fullName: (direction) => ({ fullName: direction }),
  active: (direction) => ({ active: direction }),
  createdAt: (direction) => ({ createdAt: direction }),
};

@Injectable()
export class CustomersService {
  constructor(private readonly customersRepository: CustomersRepository) {}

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
      allowedFields: CUSTOMER_SORT_FIELDS,
      fallback: {
        field: 'fullName',
        direction: 'asc',
      },
    });

    const where: Prisma.CustomerWhereInput = search
      ? {
          OR: [
            { fullName: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { cedulaRuc: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    const totalItems = await this.customersRepository.count(where);
    const items = await this.customersRepository.findMany(
      where,
      page,
      limit,
      CUSTOMER_SORTS[sort.field](sort.direction),
    );

    return {
      items,
      ...buildPaginationMeta(page, limit, totalItems),
    };
  }

  async findOne(id: number) {
    const customer = await this.customersRepository.findById(id);
    if (!customer) throw new NotFoundException(`Customer not found: ${id}`);
    return customer;
  }

  async create(dto: CreateCustomerDto) {
    const fullName = dto.fullName.trim();

    try {
      return await this.customersRepository.create({
        fullName,
        phone: dto.phone?.trim() || null,
        email: dto.email?.trim() || null,
        cedulaRuc: dto.cedulaRuc?.trim() || null,
        address: dto.address?.trim() || null,
      });
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException('Customer unique constraint violation');
      }
      throw e;
    }
  }

  async update(id: number, dto: UpdateCustomerDto) {
    const existing = await this.customersRepository.findById(id);
    if (!existing) throw new NotFoundException(`Customer not found: ${id}`);

    const nextName = dto.fullName?.trim();
    if (nextName !== undefined && nextName.length === 0) {
      throw new BadRequestException('fullName cannot be empty');
    }

    try {
      return await this.customersRepository.update(id, {
        fullName: nextName ?? undefined,
        phone: dto.phone !== undefined ? dto.phone?.trim() || null : undefined,
        email: dto.email !== undefined ? dto.email?.trim() || null : undefined,
        cedulaRuc:
          dto.cedulaRuc !== undefined ? dto.cedulaRuc?.trim() || null : undefined,
        address:
          dto.address !== undefined ? dto.address?.trim() || null : undefined,
      });
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException('Customer unique constraint violation');
      }
      throw e;
    }
  }

  async setActive(id: number, active: boolean) {
    const existing = await this.customersRepository.findById(id);
    if (!existing) throw new NotFoundException(`Customer not found: ${id}`);

    return this.customersRepository.update(id, { active });
  }
}
