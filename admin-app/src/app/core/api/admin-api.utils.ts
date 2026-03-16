import { HttpErrorResponse } from '@angular/common/http';
import { Observable, TimeoutError, map } from 'rxjs';

import { AdminApiErrorResponse, AdminApiResponse } from './admin-api.models';

function isApiErrorResponse(value: unknown): value is AdminApiErrorResponse {
  return (
    !!value &&
    typeof value === 'object' &&
    'ok' in value &&
    (value as AdminApiErrorResponse).ok === false &&
    typeof (value as AdminApiErrorResponse).message === 'string'
  );
}

export function unwrapAdminApiResponse<T>() {
  return (source: Observable<AdminApiResponse<T>>) =>
    source.pipe(
      map((response) => {
        if (response.ok) {
          return response.data;
        }

        throw new Error(response.message || 'No se pudo completar la solicitud.');
      })
    );
}

/**
 * Convierte errores HTTP, de timeout y de negocio en mensajes legibles para la UI administrativa
 * sin exponer detalles internos del transporte cuando la falla solo indica una espera excesiva.
 */
export function resolveAdminApiErrorMessage(
  error: unknown,
  fallback = 'No se pudo completar la solicitud.'
): string {
  if (error instanceof TimeoutError) {
    return 'La informacion tardo demasiado en responder. Intentalo nuevamente.';
  }

  if (error instanceof HttpErrorResponse) {
    if (isApiErrorResponse(error.error)) {
      return error.error.message;
    }

    if (error.status === 0) {
      return 'No pudimos conectarnos al sistema. Revisa tu conexion e intentalo de nuevo.';
    }

    if (error.status >= 500) {
      return 'No pudimos completar la accion en este momento. Vuelve a intentarlo.';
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
