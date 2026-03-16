import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApiResponseMetaDto {
  @ApiProperty({ example: '/api/v1/health' })
  path: string;

  @ApiProperty({ example: '7f9a3c2b' })
  requestId: string;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  timestamp: string;
}

export class ApiErrorResponseDto {
  @ApiProperty({ example: false })
  ok: false;

  @ApiProperty({ example: 'VR-01-REQUEST_INVALIDO' })
  errorCode: string;

  @ApiProperty({ example: 'La solicitud contiene errores de validacion.' })
  message: string;

  @ApiPropertyOptional({
    description: 'Detalle opcional del error',
    example: [],
  })
  details?: unknown;

  @ApiProperty({ example: '/api/v1/auth/login' })
  path: string;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  timestamp: string;

  @ApiProperty({ example: '7f9a3c2b' })
  requestId: string;
}
