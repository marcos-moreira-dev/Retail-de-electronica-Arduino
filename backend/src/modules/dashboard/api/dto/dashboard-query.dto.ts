import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

import { DateRangeQueryDto } from '../../../../common/dto/query/date-range-query.dto';
import { toIntegerOrOriginal } from '../../../../common/dto/query/query-transformers';

export class DashboardDateRangeQueryDto extends DateRangeQueryDto {}

export class DashboardInventoryOverviewQueryDto extends DateRangeQueryDto {
  @ApiPropertyOptional({
    description: 'Dias para considerar un SKU sin movimiento',
    example: 30,
  })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(1)
  @Max(365)
  daysWithoutMovement?: number;
}

export class DashboardCustomersOverviewQueryDto extends DateRangeQueryDto {
  @ApiPropertyOptional({
    description: 'Cantidad maxima de clientes destacados',
    example: 10,
  })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class DashboardAlertsQueryDto {
  @ApiPropertyOptional({
    description: 'Horas para alertar pedidos atascados',
    example: 24,
  })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(1)
  @Max(720)
  pendingOrderHours?: number;

  @ApiPropertyOptional({
    description: 'Dias para alertar compras sin recepcion',
    example: 7,
  })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(1)
  @Max(120)
  pendingPurchaseDays?: number;

  @ApiPropertyOptional({
    description: 'Margen extra sobre minStock para advertencia',
    example: 2,
  })
  @IsOptional()
  @Transform(toIntegerOrOriginal)
  @IsInt()
  @Min(0)
  @Max(100)
  lowStockMargin?: number;
}
