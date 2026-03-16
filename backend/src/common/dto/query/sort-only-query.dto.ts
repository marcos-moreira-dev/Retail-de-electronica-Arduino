import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

import {
  lowercaseTrimToUndefined,
  trimToUndefined,
} from './query-transformers';

export class SortOnlyQueryDto {
  @ApiPropertyOptional({
    description: 'Campo de ordenamiento permitido por endpoint',
    example: 'name',
  })
  @IsOptional()
  @Transform(trimToUndefined)
  @IsString()
  sort?: string;

  @ApiPropertyOptional({
    description: 'Direccion del ordenamiento',
    enum: ['asc', 'desc'],
    example: 'asc',
  })
  @IsOptional()
  @Transform(lowercaseTrimToUndefined)
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc';
}
