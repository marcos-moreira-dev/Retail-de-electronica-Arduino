import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

import {
  lowercaseTrimToUndefined,
  toIntegerOrOriginal,
  trimToUndefined,
} from './query-transformers';

export class SearchPaginationSortQueryDto {
  @ApiPropertyOptional({
    description: 'Busqueda simple preferida',
    example: 'arduino',
  })
  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  q?: string;

  @ApiPropertyOptional({
    description: 'Alias legado de q',
    example: 'arduino',
  })
  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    description: 'Tamano de pagina preferido',
    example: 20,
  })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(1)
  @Max(100)
  size?: number;

  @ApiPropertyOptional({
    description: 'Alias legado de size',
    example: 20,
  })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({
    description: 'Campo de ordenamiento permitido por endpoint',
    example: 'createdAt',
  })
  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  sort?: string;

  @ApiPropertyOptional({
    description: 'Direccion del ordenamiento',
    enum: ['asc', 'desc'],
    example: 'desc',
  })
  @IsOptional()
  @Transform(lowercaseTrimToUndefined)
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc';
}
