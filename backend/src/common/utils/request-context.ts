import { randomUUID } from 'crypto';
import { Request } from 'express';

import { ApiResponseMeta } from '../contracts/api-response.contract';
import { API_HEADERS } from '../constants/api-headers';
import { REQUEST_ATTRIBUTES } from '../constants/request-attributes';

function normalizeRequestId(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  if (normalized.length === 0) {
    return null;
  }

  return normalized.slice(0, 64);
}

function toMutableRequest(request: Request): Record<string, unknown> {
  return request as unknown as Record<string, unknown>;
}

export function createRequestId(): string {
  return randomUUID().replace(/-/g, '').slice(0, 8);
}

export function setRequestId(request: Request, requestId: string): void {
  toMutableRequest(request)[REQUEST_ATTRIBUTES.REQUEST_ID] = requestId;
}

export function resolveRequestId(request: Request): string {
  const fromAttribute = normalizeRequestId(
    toMutableRequest(request)[REQUEST_ATTRIBUTES.REQUEST_ID],
  );
  if (fromAttribute) {
    return fromAttribute;
  }

  const headerValue = request.headers[API_HEADERS.REQUEST_ID.toLowerCase()];
  const fromHeader = Array.isArray(headerValue)
    ? normalizeRequestId(headerValue[0])
    : normalizeRequestId(headerValue);

  const requestId = fromHeader ?? createRequestId();
  setRequestId(request, requestId);
  return requestId;
}

export function resolveRequestPath(request: Request): string {
  return request.originalUrl || request.url || '';
}

export function buildResponseMeta(request: Request): ApiResponseMeta {
  return {
    path: resolveRequestPath(request),
    requestId: resolveRequestId(request),
    timestamp: new Date().toISOString(),
  };
}
