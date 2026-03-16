export type ApiResponseMeta = {
  path: string;
  requestId: string;
  timestamp: string;
};

export type ApiSuccessResponse<T> = {
  ok: true;
  data: T;
  meta: ApiResponseMeta;
};

export type ApiErrorResponse = {
  ok: false;
  errorCode: string;
  message: string;
  details?: unknown;
  path: string;
  timestamp: string;
  requestId: string;
};

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export function isApiSuccessResponse(
  value: unknown,
): value is ApiSuccessResponse<unknown> {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return candidate.ok === true && candidate.meta !== undefined;
}
