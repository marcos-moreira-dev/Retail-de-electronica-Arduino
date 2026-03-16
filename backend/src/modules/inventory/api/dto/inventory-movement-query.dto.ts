import { ApiPropertyOptional } from '@nestjs/swagger';
import { MovementType } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsOptional, Min } from 'class-validator';

import { PaginationSortQueryDto } from '../../../../common/dto/query/pagination-sort-query.dto';
import {
  toIntegerOrOriginal,
  trimToUndefined,
} from '../../../../common/dto/query/query-transformers';

export class InventoryMovementQueryDto extends PaginationSortQueryDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(1)
  skuId?: number;

  @ApiPropertyOptional({ enum: MovementType })
  @IsOptional()
  @IsEnum(MovementType)
  type?: MovementType;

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
