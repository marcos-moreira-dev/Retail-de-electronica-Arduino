import { BadRequestException } from '@nestjs/common';

export type SortDirection = 'asc' | 'desc';

export type ResolvedSortQueryParams<TField extends string> = {
  field: TField;
  direction: SortDirection;
};

type ResolveSortQueryParamsInput<TField extends string> = {
  sort?: string | null;
  order?: string | null;
  allowedFields: readonly TField[];
  fallback: ResolvedSortQueryParams<TField>;
};

function normalizeText(value?: string | null) {
  if (typeof value !== 'string') return undefined;

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function normalizeDirection(
  value?: string | null,
): SortDirection | undefined {
  const normalized = normalizeText(value)?.toLowerCase();
  if (!normalized) return undefined;

  if (normalized === 'asc' || normalized === 'desc') {
    return normalized;
  }

  throw new BadRequestException(`Invalid sort direction: ${value}`);
}

export function resolveSortQueryParams<TField extends string>(
  input: ResolveSortQueryParamsInput<TField>,
): ResolvedSortQueryParams<TField> {
  const rawSort = normalizeText(input.sort);
  const explicitOrder = normalizeDirection(input.order);

  if (!rawSort) {
    return input.fallback;
  }

  let field = rawSort;
  let direction = explicitOrder ?? input.fallback.direction;

  if (rawSort.startsWith('-')) {
    field = rawSort.slice(1);
    direction = 'desc';
  } else if (rawSort.includes(':')) {
    const [fieldPart, directionPart] = rawSort.split(':', 2);
    field = fieldPart.trim();
    direction = normalizeDirection(directionPart) ?? input.fallback.direction;
  }

  const normalizedField = field.trim() as TField;
  if (!input.allowedFields.includes(normalizedField)) {
    throw new BadRequestException(
      `Invalid sort field: ${field}. Allowed: ${input.allowedFields.join(', ')}`,
    );
  }

  return {
    field: normalizedField,
    direction,
  };
}
