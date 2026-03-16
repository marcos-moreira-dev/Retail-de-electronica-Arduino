import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';

import { ApiErrorResponse } from '../contracts/api-response.contract';
import { ERROR_CODES } from '../constants/error-codes';
import { DomainError } from '../errors/domain-errors';
import { AppLoggerService } from '../logger/logger.service';
import { buildResponseMeta } from '../utils/request-context';

type MappedError = {
  status: number;
  errorCode: string;
  message: string;
  details?: unknown;
};

function extractHttpMessage(exception: HttpException): unknown {
  try {
    return exception.getResponse();
  } catch {
    return null;
  }
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger?: AppLoggerService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const meta = buildResponseMeta(request);
    const mapped = this.mapException(exception);

    this.logException(exception, mapped.status, meta);

    const payload: ApiErrorResponse = {
      ok: false,
      errorCode: mapped.errorCode,
      message: mapped.message,
      details: mapped.details ?? undefined,
      path: meta.path,
      timestamp: meta.timestamp,
      requestId: meta.requestId,
    };

    response.status(mapped.status).json(payload);
  }

  private mapException(exception: unknown): MappedError {
    if (exception instanceof DomainError) {
      return {
        status: exception.status,
        errorCode: exception.code,
        message: exception.message,
        details: exception.details ?? undefined,
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.mapPrismaError(exception);
    }

    if (exception instanceof Prisma.PrismaClientInitializationError) {
      return {
        status: HttpStatus.SERVICE_UNAVAILABLE,
        errorCode: ERROR_CODES.SERVICE_UNAVAILABLE,
        message:
          'La base de datos no esta disponible. Verifica PostgreSQL antes de reintentar.',
      };
    }

    if (exception instanceof HttpException) {
      return this.mapHttpException(exception);
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: ERROR_CODES.INTERNAL_ERROR,
      message: 'Error interno del servidor.',
    };
  }

  private mapHttpException(exception: HttpException): MappedError {
    const status = exception.getStatus();
    const raw = extractHttpMessage(exception);
    let errorCode = this.mapHttpStatusToCode(status);
    let message = this.defaultMessage(status);
    let details: unknown = undefined;

    if (typeof raw === 'string') {
      message = raw;
    } else if (raw && typeof raw === 'object') {
      const payload = raw as Record<string, unknown>;

      if (typeof payload.errorCode === 'string') {
        errorCode = payload.errorCode;
      }

      if (typeof payload.message === 'string') {
        message = payload.message;
      } else if (Array.isArray(payload.message)) {
        errorCode = ERROR_CODES.VALIDATION_ERROR;
        message = 'La solicitud contiene errores de validacion.';
        details = payload.message;
      }

      if (payload.details !== undefined) {
        details = payload.details;
      }
    } else if (exception.message) {
      message = exception.message;
    }

    return {
      status,
      errorCode,
      message,
      details,
    };
  }

  private mapPrismaError(
    exception: Prisma.PrismaClientKnownRequestError,
  ): MappedError {
    if (exception.code === 'P2002') {
      return {
        status: HttpStatus.CONFLICT,
        errorCode: ERROR_CODES.PRISMA_UNIQUE,
        message: 'El registro viola una restriccion unica.',
        details: exception.meta ?? undefined,
      };
    }

    if (exception.code === 'P2003') {
      return {
        status: HttpStatus.BAD_REQUEST,
        errorCode: ERROR_CODES.PRISMA_FK,
        message: 'La referencia enviada no es valida.',
        details: exception.meta ?? undefined,
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: ERROR_CODES.INTERNAL_ERROR,
      message: 'Error de base de datos.',
      details: {
        prismaCode: exception.code,
      },
    };
  }

  private mapHttpStatusToCode(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return ERROR_CODES.BAD_REQUEST;
      case HttpStatus.UNAUTHORIZED:
        return ERROR_CODES.UNAUTHORIZED;
      case HttpStatus.TOO_MANY_REQUESTS:
        return ERROR_CODES.TOO_MANY_REQUESTS;
      case HttpStatus.FORBIDDEN:
        return ERROR_CODES.FORBIDDEN;
      case HttpStatus.NOT_FOUND:
        return ERROR_CODES.NOT_FOUND;
      case HttpStatus.CONFLICT:
        return ERROR_CODES.CONFLICT;
      case HttpStatus.NOT_IMPLEMENTED:
        return ERROR_CODES.ENDPOINT_NOT_IMPLEMENTED;
      case HttpStatus.SERVICE_UNAVAILABLE:
        return ERROR_CODES.SERVICE_UNAVAILABLE;
      default:
        return ERROR_CODES.INTERNAL_ERROR;
    }
  }

  private defaultMessage(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 'La solicitud no es valida.';
      case HttpStatus.UNAUTHORIZED:
        return 'No autorizado.';
      case HttpStatus.TOO_MANY_REQUESTS:
        return 'Demasiadas solicitudes en un periodo corto.';
      case HttpStatus.FORBIDDEN:
        return 'Acceso denegado.';
      case HttpStatus.NOT_FOUND:
        return 'Recurso no encontrado.';
      case HttpStatus.CONFLICT:
        return 'La operacion entra en conflicto con el estado actual.';
      case HttpStatus.NOT_IMPLEMENTED:
        return 'El endpoint existe pero aun no esta implementado.';
      case HttpStatus.SERVICE_UNAVAILABLE:
        return 'Servicio temporalmente no disponible.';
      default:
        return 'Error interno del servidor.';
    }
  }

  private logException(
    exception: unknown,
    status: number,
    meta: { path: string; requestId: string },
  ): void {
    if (!this.logger) {
      return;
    }

    const logMeta = {
      ...meta,
      status,
    };

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error('HTTP request failed', exception, logMeta);
      return;
    }

    this.logger.warn('HTTP request returned handled error', logMeta);
  }
}
