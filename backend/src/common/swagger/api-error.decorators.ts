import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from '@nestjs/swagger';

import { ERROR_CODES } from '../constants/error-codes';
import { ApiErrorResponseDto } from './api-envelope.models';

type ErrorOptions = {
  badRequest?: boolean;
  unauthorized?: boolean;
  tooManyRequests?: boolean;
  forbidden?: boolean;
  notFound?: boolean;
  conflict?: boolean;
};

function errorSchema(example: {
  errorCode: string;
  message: string;
}) {
  return {
    allOf: [
      {
        $ref: getSchemaPath(ApiErrorResponseDto),
      },
      {
        type: 'object',
        properties: {
          ok: { example: false },
          errorCode: { example: example.errorCode },
          message: { example: example.message },
        },
      },
    ],
  };
}

export function ApiErrorResponses(options: ErrorOptions) {
  const decorators = [ApiExtraModels(ApiErrorResponseDto)];

  if (options.badRequest) {
    decorators.push(
      ApiBadRequestResponse({
        description: 'Solicitud invalida o error de validacion',
        schema: errorSchema({
          errorCode: ERROR_CODES.BAD_REQUEST,
          message: 'La solicitud no es valida.',
        }),
      }),
    );
  }

  if (options.unauthorized) {
    decorators.push(
      ApiUnauthorizedResponse({
        description: 'Token ausente o invalido',
        schema: errorSchema({
          errorCode: ERROR_CODES.UNAUTHORIZED,
          message: 'No autorizado.',
        }),
      }),
    );
  }

  if (options.tooManyRequests) {
    decorators.push(
      ApiTooManyRequestsResponse({
        description: 'Demasiados intentos o solicitudes en un periodo corto',
        schema: errorSchema({
          errorCode: ERROR_CODES.TOO_MANY_REQUESTS,
          message: 'Demasiadas solicitudes en un periodo corto.',
        }),
      }),
    );
  }

  if (options.forbidden) {
    decorators.push(
      ApiForbiddenResponse({
        description: 'El rol autenticado no tiene permiso',
        schema: errorSchema({
          errorCode: ERROR_CODES.FORBIDDEN,
          message: 'Acceso denegado.',
        }),
      }),
    );
  }

  if (options.notFound) {
    decorators.push(
      ApiNotFoundResponse({
        description: 'Recurso no encontrado',
        schema: errorSchema({
          errorCode: ERROR_CODES.NOT_FOUND,
          message: 'Recurso no encontrado.',
        }),
      }),
    );
  }

  if (options.conflict) {
    decorators.push(
      ApiConflictResponse({
        description: 'Conflicto de regla de negocio o de estado',
        schema: errorSchema({
          errorCode: ERROR_CODES.CONFLICT,
          message: 'La operacion entra en conflicto con el estado actual.',
        }),
      }),
    );
  }

  return applyDecorators(...decorators);
}
