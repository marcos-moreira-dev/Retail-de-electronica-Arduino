import { ApiPropertyOptional } from '@nestjs/swagger';
import { OrderChannel } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

import { DateRangeQueryDto } from '../../../../common/dto/query/date-range-query.dto';
import {
  toIntegerOrOriginal,
  trimToUndefined,
} from '../../../../common/dto/query/query-transformers';

export class SalesDateRangeQueryDto extends DateRangeQueryDto {}

export class TopProductsReportQueryDto extends DateRangeQueryDto {
  @ApiPropertyOptional({
    description: 'Cantidad maxima de registros',
    example: 10,
  })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  @ApiPropertyOptional({
    description: 'Criterio de ranking',
    enum: ['units', 'money'],
    example: 'units',
  })
  @IsOptional()
  @Transform(trimToUndefined)
  @IsIn(['units', 'money'])
  mode?: 'units' | 'money';
}

export class LowStockReportQueryDto {
  @ApiPropertyOptional({
    description: 'Umbral opcional para bajo stock',
    example: 5,
  })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(0)
  threshold?: number;
}

export class TopCustomersReportQueryDto extends DateRangeQueryDto {
  @ApiPropertyOptional({
    description: 'Cantidad maxima de registros',
    example: 10,
  })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class PendingOrdersReportQueryDto {
  @ApiPropertyOptional({
    description: 'Canal de pedido a filtrar',
    enum: OrderChannel,
    example: OrderChannel.WHATSAPP,
  })
  @IsOptional()
  @IsEnum(OrderChannel)
  channel?: OrderChannel;
}
