import { BadRequestException, ValidationError } from '@nestjs/common';
import { ERROR_CODES } from '../constants/error-codes';

export type ValidationErrorDetail = {
  field: string;
  code: string;
  message: string;
};

function flattenValidationErrors(
  errors: ValidationError[],
  parentField = '',
): ValidationErrorDetail[] {
  const details: ValidationErrorDetail[] = [];

  for (const error of errors) {
    const field = parentField
      ? `${parentField}.${error.property}`
      : error.property;

    if (error.constraints) {
      for (const [code, message] of Object.entries(error.constraints)) {
        details.push({
          field,
          code,
          message,
        });
      }
    }

    if (error.children && error.children.length > 0) {
      details.push(...flattenValidationErrors(error.children, field));
    }
  }

  return details;
}

export function buildValidationException(
  errors: ValidationError[],
): BadRequestException {
  const details = flattenValidationErrors(errors);

  return new BadRequestException({
    errorCode: ERROR_CODES.VALIDATION_ERROR,
    message: 'La solicitud contiene errores de validacion.',
    details:
      details.length > 0
        ? details
        : [
            {
              field: 'request',
              code: 'invalid',
              message: 'La solicitud contiene errores de validacion.',
            },
          ],
  });
}
