import { applyDecorators, Type } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiExtraModels,
  ApiOkResponse,
  getSchemaPath,
} from '@nestjs/swagger';

import {
  ApiErrorResponseDto,
  ApiResponseMetaDto,
} from './api-envelope.models';

type EnvelopeStatus = 'ok' | 'created';
type TotalKey = 'total' | 'totalItems';

function buildEnvelopeSchema(
  model: Type<unknown>,
  options: {
    isArray?: boolean;
    paginated?: boolean;
    totalKey?: TotalKey;
  },
) {
  const totalKey = options.totalKey ?? 'total';

  let dataSchema: Record<string, unknown> = {
    $ref: getSchemaPath(model),
  };

  if (options.isArray) {
    dataSchema = {
      type: 'array',
      items: {
        $ref: getSchemaPath(model),
      },
    };
  }

  if (options.paginated) {
    dataSchema = {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: {
            $ref: getSchemaPath(model),
          },
        },
        page: {
          type: 'integer',
          example: 1,
        },
        limit: {
          type: 'integer',
          example: 20,
        },
        [totalKey]: {
          type: 'integer',
          example: 42,
        },
        totalPages: {
          type: 'integer',
          example: 3,
        },
      },
      required: ['items', 'page', 'limit', totalKey, 'totalPages'],
    };
  }

  return {
    allOf: [
      {
        type: 'object',
        properties: {
          ok: {
            type: 'boolean',
            example: true,
          },
          data: dataSchema,
          meta: {
            $ref: getSchemaPath(ApiResponseMetaDto),
          },
        },
        required: ['ok', 'data', 'meta'],
      },
    ],
  };
}

export function ApiEnvelopeResponse(
  model: Type<unknown>,
  options: {
    description?: string;
    status?: EnvelopeStatus;
    isArray?: boolean;
    paginated?: boolean;
    totalKey?: TotalKey;
  } = {},
) {
  const status = options.status ?? 'ok';
  const schema = buildEnvelopeSchema(model, options);
  const responseDecorator =
    status === 'created'
      ? ApiCreatedResponse({
          description: options.description,
          schema,
        })
      : ApiOkResponse({
          description: options.description,
          schema,
        });

  return applyDecorators(
    ApiExtraModels(ApiResponseMetaDto, ApiErrorResponseDto, model),
    responseDecorator,
  );
}
