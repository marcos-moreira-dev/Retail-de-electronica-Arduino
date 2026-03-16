import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import {
  resolveSortQueryParams,
  SortDirection,
} from '../../../common/utils/sort-query';
import { RolesRepository } from '../infrastructure/roles.repository';

const ROLE_SORT_FIELDS = ['id', 'name', 'createdAt'] as const;

type RoleSortField = (typeof ROLE_SORT_FIELDS)[number];

const ROLE_SORTS: Record<
  RoleSortField,
  (direction: SortDirection) => Prisma.RoleOrderByWithRelationInput
> = {
  id: (direction) => ({ id: direction }),
  name: (direction) => ({ name: direction }),
  createdAt: (direction) => ({ createdAt: direction }),
};

@Injectable()
export class RolesService {
  constructor(private readonly rolesRepository: RolesRepository) {}

  async findAll(params?: { sort?: string; order?: string }) {
    const sort = resolveSortQueryParams({
      sort: params?.sort,
      order: params?.order,
      allowedFields: ROLE_SORT_FIELDS,
      fallback: {
        field: 'name',
        direction: 'asc',
      },
    });

    return this.rolesRepository.findAll(ROLE_SORTS[sort.field](sort.direction));
  }
}
