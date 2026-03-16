import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { InventoryReasonCode } from '@prisma/client';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  NotEquals,
} from 'class-validator';

export class CreateAdjustmentDto {
  @ApiProperty({
    description: 'ID del SKU a ajustar',
    example: 1,
  })
  @IsInt()
  skuId: number;

  @ApiProperty({
    description:
      'Cantidad del ajuste. Puede ser positiva o negativa. No puede ser 0.',
    example: -2,
  })
  @IsInt()
  @NotEquals(0)
  quantity: number;

  @ApiPropertyOptional({
    enum: InventoryReasonCode,
    example: InventoryReasonCode.AJUSTE_MANUAL,
    description: 'Codigo estructurado del ajuste de inventario',
  })
  @IsOptional()
  @IsEnum(InventoryReasonCode)
  reasonCode?: InventoryReasonCode;

  @ApiPropertyOptional({
    description: 'Motivo libre del ajuste',
    example: 'Conteo fisico: faltaban 2 unidades',
  })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({
    example: 1,
    description: 'Se obtiene del JWT. Campo interno.',
  })
  @IsOptional()
  @IsInt()
  createdById: number;
}
