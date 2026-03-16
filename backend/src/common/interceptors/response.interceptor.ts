import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request } from 'express';
import { Observable, map } from 'rxjs';

import {
  ApiSuccessResponse,
  isApiSuccessResponse,
} from '../contracts/api-response.contract';
import { buildResponseMeta } from '../utils/request-context';

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiSuccessResponse<unknown> | unknown> {
    if (context.getType<'http'>() !== 'http') {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<Request>();

    return next.handle().pipe(
      map((data) => {
        if (isApiSuccessResponse(data)) {
          return data;
        }

        return {
          ok: true,
          data: data ?? null,
          meta: buildResponseMeta(request),
        };
      }),
    );
  }
}
