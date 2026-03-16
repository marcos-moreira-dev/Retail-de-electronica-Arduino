import { normalizePagination } from '../../../common/utils/pagination';

export type PaginationResult<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export function normalizePageLimit(page?: number, limit?: number) {
  const normalized = normalizePagination({
    page,
    limit,
  });

  return {
    page: normalized.page,
    limit: normalized.limit,
  };
}
