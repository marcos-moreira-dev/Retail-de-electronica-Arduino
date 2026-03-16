import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { AppLoggerService } from '../../../common/logger/logger.service';
import {
  buildPaginationMeta,
  normalizePagination,
  PaginatedList,
} from '../../../common/utils/pagination';
import {
  resolveSortQueryParams,
  SortDirection,
} from '../../../common/utils/sort-query';
import { parseDateOrThrow } from '../../shared/application/date.util';
import { AuditRepository } from '../infrastructure/audit.repository';

export type RecordAuditLogInput = {
  module: string;
  action: string;
  entityType: string;
  entityId?: number | null;
  summary: string;
  requestId?: string | null;
  userId?: number | null;
  metadata?: Prisma.InputJsonValue;
};

const AUDIT_SORT_FIELDS = [
  'createdAt',
  'module',
  'action',
  'entityType',
] as const;

type AuditSortField = (typeof AUDIT_SORT_FIELDS)[number];

const AUDIT_SORTS: Record<
  AuditSortField,
  (direction: SortDirection) => Prisma.AuditLogOrderByWithRelationInput
> = {
  createdAt: (direction) => ({ createdAt: direction }),
  module: (direction) => ({ module: direction }),
  action: (direction) => ({ action: direction }),
  entityType: (direction) => ({ entityType: direction }),
};

@Injectable()
export class AuditService {
  constructor(
    private readonly auditRepository: AuditRepository,
    private readonly logger: AppLoggerService,
  ) {}

  async record(input: RecordAuditLogInput): Promise<void> {
    try {
      await this.auditRepository.create({
        module: input.module,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        summary: input.summary,
        requestId: input.requestId ?? null,
        userId: input.userId ?? null,
        metadata: input.metadata,
      });
    } catch (error) {
      this.logger.warn('Audit log write failed', {
        module: input.module,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        requestId: input.requestId ?? null,
        userId: input.userId ?? null,
      });
      this.logger.error('Audit log write failed details', error);
    }
  }

  async findAll(params: {
    module?: string;
    action?: string;
    entityType?: string;
    entityId?: number;
    userId?: number;
    requestId?: string;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
    sort?: string;
    order?: string;
  }): Promise<PaginatedList<any>> {
    const { page, limit, skip, take } = normalizePagination(params);
    const fromDate = parseDateOrThrow(params.from, 'from');
    const toDate = parseDateOrThrow(params.to, 'to');
    const sort = resolveSortQueryParams({
      sort: params.sort,
      order: params.order,
      allowedFields: AUDIT_SORT_FIELDS,
      fallback: {
        field: 'createdAt',
        direction: 'desc',
      },
    });

    const where: Prisma.AuditLogWhereInput = {
      ...(params.module ? { module: params.module.trim() } : {}),
      ...(params.action ? { action: params.action.trim() } : {}),
      ...(params.entityType ? { entityType: params.entityType.trim() } : {}),
      ...(params.entityId ? { entityId: params.entityId } : {}),
      ...(params.userId ? { userId: params.userId } : {}),
      ...(params.requestId ? { requestId: params.requestId.trim() } : {}),
      ...(fromDate || toDate
        ? {
            createdAt: {
              ...(fromDate ? { gte: fromDate } : {}),
              ...(toDate ? { lte: toDate } : {}),
            },
          }
        : {}),
    };

    const totalItems = await this.auditRepository.count(where);
    const items = await this.auditRepository.findMany(
      where,
      skip,
      take,
      AUDIT_SORTS[sort.field](sort.direction),
    );

    return {
      items,
      ...buildPaginationMeta(page, limit, totalItems),
    };
  }

  async findOne(id: number) {
    const auditLog = await this.auditRepository.findById(id);
    if (!auditLog) {
      throw new NotFoundException(`Audit log not found: ${id}`);
    }

    return auditLog;
  }
}
