import { TransformFnParams } from 'class-transformer';

function normalizeStringValue(value: unknown): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  const normalized = String(value).trim();
  return normalized.length > 0 ? normalized : undefined;
}

export function trimToUndefined({ value }: TransformFnParams) {
  return normalizeStringValue(value);
}

export function lowercaseTrimToUndefined({ value }: TransformFnParams) {
  const normalized = normalizeStringValue(value);
  return normalized?.toLowerCase();
}

export function toIntegerOrOriginal({ value }: TransformFnParams) {
  const normalized = normalizeStringValue(value);
  if (normalized === undefined) {
    return undefined;
  }

  const parsed = Number(normalized);
  if (Number.isInteger(parsed)) {
    return parsed;
  }

  return value;
}

export function toBooleanOrOriginal({ value }: TransformFnParams) {
  const normalized = normalizeStringValue(value);
  if (normalized === undefined) {
    return undefined;
  }

  if (normalized.toLowerCase() === 'true') {
    return true;
  }

  if (normalized.toLowerCase() === 'false') {
    return false;
  }

  return value;
}
