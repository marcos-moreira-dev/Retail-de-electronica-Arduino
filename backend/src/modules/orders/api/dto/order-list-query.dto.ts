import { ApiPropertyOptional } from '@nestjs/swagger';
import { OrderChannel, OrderStatus, ShippingStatus, ShippingType } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsOptional, Min } from 'class-validator';

import { SearchPaginationSortQueryDto } from '../../../../common/dto/query/search-pagination-sort-query.dto';
import {
  toBooleanOrOriginal,
  toIntegerOrOriginal,
} from '../../../../common/dto/query/query-transformers';

export class OrderListQueryDto extends SearchPaginationSortQueryDto {
  @ApiPropertyOptional({ enum: OrderStatus })
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @ApiPropertyOptional({ enum: OrderChannel })
  @IsOptional()
  @IsEnum(OrderChannel)
  channel?: OrderChannel;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(1)
  customerId?: number;

  @ApiPropertyOptional({ enum: ShippingType })
  @IsOptional()
  @IsEnum(ShippingType)
  shippingType?: ShippingType;

  @ApiPropertyOptional({ enum: ShippingStatus })
  @IsOptional()
  @IsEnum(ShippingStatus)
  shippingStatus?: ShippingStatus;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Transform(toBooleanOrOriginal)
  @IsBoolean()
  hasShipping?: boolean;
}
