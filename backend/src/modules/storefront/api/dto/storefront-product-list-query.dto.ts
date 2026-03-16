import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

import { SearchPaginationSortQueryDto } from '../../../../common/dto/query/search-pagination-sort-query.dto';
import { toIntegerOrOriginal } from '../../../../common/dto/query/query-transformers';

export class StorefrontProductListQueryDto extends SearchPaginationSortQueryDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(1)
  categoryId?: number;
}
