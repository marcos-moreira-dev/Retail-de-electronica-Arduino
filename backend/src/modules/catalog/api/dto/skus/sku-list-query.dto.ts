import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';

import { SearchPaginationSortQueryDto } from '../../../../../common/dto/query/search-pagination-sort-query.dto';
import {
  toBooleanOrOriginal,
  toIntegerOrOriginal,
} from '../../../../../common/dto/query/query-transformers';

export class SkuListQueryDto extends SearchPaginationSortQueryDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(1)
  productId?: number;

  @ApiPropertyOptional({
    description: 'Filtrar por estado operativo',
    example: true,
  })
  @IsOptional()
  @Transform(toBooleanOrOriginal)
  @IsBoolean()
  active?: boolean;
}
