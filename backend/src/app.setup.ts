import cookieParser from 'cookie-parser';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { AppLoggerService } from './common/logger/logger.service';
import { createCookieSessionOriginGuardMiddleware } from './common/middleware/cookie-session-origin-guard.middleware';
import { requestIdMiddleware } from './common/middleware/request-id.middleware';
import { createRequestLoggingMiddleware } from './common/middleware/request-logging.middleware';
import { createSecurityHeadersMiddleware } from './common/middleware/security-headers.middleware';
import { buildValidationException } from './common/validation/validation-error.util';

/**
 * Define una sola vez el contrato Swagger/OpenAPI expuesto por la aplicacion para que la UI web y
 * los artefactos versionados compartan exactamente la misma configuracion base del documento.
 */
export function buildSwaggerConfig() {
  return new DocumentBuilder()
    .setTitle('Arduino Store API')
    .setDescription('Backend V1 - Tienda Arduino')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
}

export function configureApp(app: INestApplication): { apiPrefix: string } {
  const configService = app.get(ConfigService);
  const apiPrefix = configService.get<string>('apiPrefix') || '/api/v1';
  const logger = app.get(AppLoggerService);
  const cors = configService.get<{
    enabled?: boolean;
    allowedOrigins?: string[];
    allowedMethods?: string[];
    allowedHeaders?: string[];
    exposedHeaders?: string[];
    allowCredentials?: boolean;
    maxAgeSeconds?: number;
  }>('security.cors');
  const headers = configService.get<{
    referrerPolicy?: string;
    permissionsPolicy?: string;
    hstsEnabled?: boolean;
    hstsMaxAgeSeconds?: number;
    hstsIncludeSubdomains?: boolean;
  }>('security.headers');
  const csrf = configService.get<{
    originCheckEnabled?: boolean;
    allowedOrigins?: string[];
  }>('security.csrf');
  const allowedOrigins = cors?.allowedOrigins ?? [];

  app.setGlobalPrefix(apiPrefix);
  if (cors?.enabled !== false) {
    app.enableCors({
      origin: allowedOrigins.length > 0 ? allowedOrigins : false,
      methods: cors?.allowedMethods,
      allowedHeaders: cors?.allowedHeaders,
      exposedHeaders: cors?.exposedHeaders,
      credentials: cors?.allowCredentials,
      maxAge: cors?.maxAgeSeconds,
    });
  }
  app.use(requestIdMiddleware);
  app.use(cookieParser());
  app.use(
    createCookieSessionOriginGuardMiddleware({
      enabled: csrf?.originCheckEnabled !== false,
      allowedOrigins: csrf?.allowedOrigins ?? allowedOrigins,
    }),
  );
  app.use(createRequestLoggingMiddleware(logger));
  app.use(createSecurityHeadersMiddleware(headers ?? {}));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: buildValidationException,
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter(logger));
  app.useGlobalInterceptors(new ResponseInterceptor());

  const document = SwaggerModule.createDocument(app, buildSwaggerConfig());
  SwaggerModule.setup(`${apiPrefix}/docs`, app, document);

  return { apiPrefix };
}
