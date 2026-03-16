import { HttpErrorResponse } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { ApiErrorResponse, ApiResponse } from './storefront-api.models';

function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  return (
    !!value &&
    typeof value === 'object' &&
    'ok' in value &&
    (value as ApiErrorResponse).ok === false &&
    typeof (value as ApiErrorResponse).message === 'string'
  );
}

export function unwrapApiResponse<T>() {
  return (source: Observable<ApiResponse<T>>) =>
    source.pipe(
      map((response) => {
        if (response.ok) {
          return response.data;
        }

        throw new Error(response.message || 'No se pudo completar la solicitud.');
      })
    );
}

export function resolveApiErrorMessage(
  error: unknown,
  fallback = 'No se pudo completar la solicitud.'
): string {
  if (error instanceof HttpErrorResponse) {
    if (isApiErrorResponse(error.error)) {
      return error.error.message;
    }

    if (error.status === 0) {
      return 'Parece que no tienes conexion. Revisa internet y vuelve a intentarlo.';
    }

    if (error.status >= 500) {
      return 'No pudimos continuar con tu solicitud en este momento. Intenta nuevamente en unos minutos.';
    }

    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error.trim();
    }

    if (error.message) {
      return error.message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
