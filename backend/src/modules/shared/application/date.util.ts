import { BadRequestException } from '@nestjs/common';

export function parseDateOrThrow(value?: string, label = 'date') {
  if (!value) return undefined;

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException(`Invalid ${label}: ${value}`);
  }

  return parsed;
}
