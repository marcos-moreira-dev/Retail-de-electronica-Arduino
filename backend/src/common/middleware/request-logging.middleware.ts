import { NextFunction, Request, Response } from 'express';
import { AppLoggerService } from '../logger/logger.service';
import { resolveRequestId, resolveRequestPath } from '../utils/request-context';

type RequestUser = {
  id?: unknown;
};

export function createRequestLoggingMiddleware(logger: AppLoggerService) {
  return (request: Request, response: Response, next: NextFunction): void => {
    const startedAt = Date.now();
    const requestId = resolveRequestId(request);

    response.on('finish', () => {
      const user = (request as Request & { user?: RequestUser }).user;

      logger.info('HTTP request completed', {
        requestId,
        method: request.method,
        path: resolveRequestPath(request),
        statusCode: response.statusCode,
        durationMs: Date.now() - startedAt,
        userId: user?.id ?? null,
      });
    });

    next();
  };
}
