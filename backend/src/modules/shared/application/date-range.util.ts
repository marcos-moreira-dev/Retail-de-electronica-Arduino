import { BadRequestException } from '@nestjs/common';

export type DateRangeWhere = Record<string, Date> | undefined;

export function parseDateOnlyUTC(value: string, label = 'date'): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) {
    throw new BadRequestException(
      `Invalid ${label} format: ${value} (expected YYYY-MM-DD)`,
    );
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day)
  ) {
    throw new BadRequestException(`Invalid ${label}: ${value}`);
  }

  return new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
}

export function toExclusiveEndUTC(to?: string, label = 'date') {
  if (!to) return undefined;

  const date = parseDateOnlyUTC(to, label);
  date.setUTCDate(date.getUTCDate() + 1);
  return date;
}

export function buildDateRangeWhere(params: {
  from?: string;
  to?: string;
  label?: string;
}): DateRangeWhere {
  const where: Record<string, Date> = {};

  if (params.from) {
    where.gte = parseDateOnlyUTC(params.from, params.label ?? 'date');
  }

  const exclusiveEnd = toExclusiveEndUTC(params.to, params.label ?? 'date');
  if (exclusiveEnd) {
    where.lt = exclusiveEnd;
  }

  return Object.keys(where).length > 0 ? where : undefined;
}

export function dayKeyUTC(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function hoursBetween(
  start?: Date | null,
  end?: Date | null,
): number | null {
  if (!start || !end) return null;

  return (end.getTime() - start.getTime()) / (1000 * 60 * 60);
}

export function daysBetween(start?: Date | null, end?: Date | null): number | null {
  if (!start || !end) return null;

  return (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
}
