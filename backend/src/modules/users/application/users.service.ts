import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, RoleName } from '@prisma/client';
import bcrypt from 'bcrypt';

import {
  buildPaginationMeta,
  normalizePagination,
  PaginatedList,
} from '../../../common/utils/pagination';
import {
  resolveSortQueryParams,
  SortDirection,
} from '../../../common/utils/sort-query';
import { CreateUserDto } from '../api/dto/create-user.dto';
import { UpdateUserDto } from '../api/dto/update-user.dto';
import { UsersRepository } from '../infrastructure/users.repository';

const USER_SORT_FIELDS = [
  'id',
  'name',
  'username',
  'active',
  'createdAt',
] as const;

type UserSortField = (typeof USER_SORT_FIELDS)[number];

const USER_SORTS: Record<
  UserSortField,
  (direction: SortDirection) => Prisma.UserOrderByWithRelationInput
> = {
  id: (direction) => ({ id: direction }),
  name: (direction) => ({ name: direction }),
  username: (direction) => ({ username: direction }),
  active: (direction) => ({ active: direction }),
  createdAt: (direction) => ({ createdAt: direction }),
};

const USER_ROLE_NAMES = new Set(Object.values(RoleName));

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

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
      allowedFields: USER_SORT_FIELDS,
      fallback: {
        field: 'id',
        direction: 'asc',
      },
    });

    const where: Prisma.UserWhereInput = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { username: { contains: search, mode: 'insensitive' } },
            ...(USER_ROLE_NAMES.has(search.toUpperCase() as RoleName)
              ? [{ role: { name: { equals: search.toUpperCase() as RoleName } } }]
              : []),
          ],
        }
      : {};

    const totalItems = await this.usersRepository.count(where);
    const items = await this.usersRepository.findMany(
      where,
      page,
      limit,
      USER_SORTS[sort.field](sort.direction),
    );

    return {
      items,
      ...buildPaginationMeta(page, limit, totalItems),
    };
  }

  async findOne(id: number) {
    const user = await this.usersRepository.findById(id);
    if (!user) throw new NotFoundException(`User not found: ${id}`);
    return user;
  }

  async create(dto: CreateUserDto) {
    const role = await this.usersRepository.findRoleById(dto.roleId);
    if (!role) throw new NotFoundException(`Role not found: ${dto.roleId}`);

    const username = dto.username.trim().toLowerCase();
    const name = dto.name.trim();
    const passwordHash = await bcrypt.hash(dto.password, 10);

    try {
      return await this.usersRepository.create({
        roleId: dto.roleId,
        name,
        username,
        passwordHash,
        active: dto.active ?? true,
      });
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException('Username already exists');
      }
      throw e;
    }
  }

  async update(id: number, dto: UpdateUserDto) {
    const existing = await this.usersRepository.findRawById(id);
    if (!existing) throw new NotFoundException(`User not found: ${id}`);

    if (dto.roleId !== undefined) {
      const role = await this.usersRepository.findRoleById(dto.roleId);
      if (!role) throw new NotFoundException(`Role not found: ${dto.roleId}`);
    }

    const nextUsername =
      dto.username !== undefined ? dto.username.trim().toLowerCase() : undefined;
    if (nextUsername !== undefined && nextUsername.length === 0) {
      throw new BadRequestException('username cannot be empty');
    }

    const nextName = dto.name !== undefined ? dto.name.trim() : undefined;
    if (nextName !== undefined && nextName.length === 0) {
      throw new BadRequestException('name cannot be empty');
    }

    const updateData: Prisma.UserUncheckedUpdateInput = {
      roleId: dto.roleId ?? undefined,
      username: nextUsername ?? undefined,
      name: nextName ?? undefined,
      active: dto.active ?? undefined,
    };

    if (dto.password !== undefined) {
      updateData.passwordHash = await bcrypt.hash(dto.password, 10);
    }

    /**
     * Cambios de password o desactivacion invalidan tokens ya emitidos para evitar que una sesion
     * previa sobreviva despues de una rotacion de credencial o de una baja operativa del usuario.
     */
    if (dto.password !== undefined || dto.active === false) {
      updateData.sessionVersion = {
        increment: 1,
      };
    }

    try {
      return await this.usersRepository.update(id, updateData);
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException('Username already exists');
      }
      throw e;
    }
  }

  async setActive(id: number, active: boolean) {
    const existing = await this.usersRepository.findRawById(id);
    if (!existing) throw new NotFoundException(`User not found: ${id}`);

    return this.usersRepository.update(id, {
      active,
      ...(active
        ? {}
        : {
            sessionVersion: {
              increment: 1,
            },
          }),
    });
  }
}
