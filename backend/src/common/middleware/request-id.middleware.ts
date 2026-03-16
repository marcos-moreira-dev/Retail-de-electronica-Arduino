import { NextFunction, Request, Response } from 'express';
import { API_HEADERS } from '../constants/api-headers';
import { resolveRequestId } from '../utils/request-context';

export function requestIdMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const requestId = resolveRequestId(request);
  response.setHeader(API_HEADERS.REQUEST_ID, requestId);
  next();
}
