import { ApiPropertyOptional } from '@nestjs/swagger';
import { SaleStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsDateString, IsEnum, IsOptional } from 'class-validator';

import { PaginationSortQueryDto } from '../../../../common/dto/query/pagination-sort-query.dto';
import { trimToUndefined } from '../../../../common/dto/query/query-transformers';

export class SaleListQueryDto extends PaginationSortQueryDto {
  @ApiPropertyOptional({ enum: SaleStatus })
  @IsOptional()
  @IsEnum(SaleStatus)
  status?: SaleStatus;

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
