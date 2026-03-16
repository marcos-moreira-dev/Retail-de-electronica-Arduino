import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, IsString, Min } from 'class-validator';

import { PaginationSortQueryDto } from '../../../../common/dto/query/pagination-sort-query.dto';
import {
  toIntegerOrOriginal,
  trimToUndefined,
} from '../../../../common/dto/query/query-transformers';

export class AuditListQueryDto extends PaginationSortQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  module?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  action?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  entityType?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(1)
  entityId?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(1)
  userId?: number;

  @ApiPropertyOptional({ example: '7f9a3c2b' })
  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  requestId?: string;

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
