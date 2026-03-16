export type RawListQueryParams = {
  q?: string | null;
  search?: string | null;
  page?: string | number | null;
  size?: string | number | null;
  limit?: string | number | null;
};

export type ResolvedListQueryParams = {
  search?: string;
  page?: number;
  limit?: number;
};

function normalizeText(value?: string | null): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function normalizeNumber(
  value?: string | number | null,
): number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  const parsed =
    typeof value === 'number' ? value : Number.parseInt(value, 10);

  return Number.isFinite(parsed) ? parsed : undefined;
}

export function resolveListQueryParams(
  params: RawListQueryParams,
): ResolvedListQueryParams {
  return {
    search: normalizeText(params.q) ?? normalizeText(params.search),
    page: normalizeNumber(params.page),
    limit: normalizeNumber(params.size) ?? normalizeNumber(params.limit),
  };
}
