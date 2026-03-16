import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional } from 'class-validator';

import { trimToUndefined } from './query-transformers';

export class DateRangeQueryDto {
  @ApiPropertyOptional({
    description: 'Fecha inicial',
    example: '2026-03-01',
  })
  @IsOptional()
  @Transform(trimToUndefined)
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({
    description: 'Fecha final',
    example: '2026-03-06',
  })
  @IsOptional()
  @Transform(trimToUndefined)
  @IsDateString()
  to?: string;
}
