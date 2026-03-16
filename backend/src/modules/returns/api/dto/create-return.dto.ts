import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReturnCondition, ReturnReasonCode } from '@prisma/client';

class CreateReturnItemDto {
  @ApiProperty({ example: 1, description: 'ID del SKU' })
  @IsInt()
  skuId: number;

  @ApiProperty({ example: 1, description: 'Cantidad devuelta (>= 1)' })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiPropertyOptional({
    enum: ReturnCondition,
    example: ReturnCondition.NUEVO,
    description: 'Condicion del producto devuelto',
  })
  @IsOptional()
  @IsEnum(ReturnCondition)
  condition?: ReturnCondition;
}

export class CreateReturnDto {
  @ApiPropertyOptional({
    example: 1,
    description: 'Se obtiene del JWT. Campo interno.',
  })
  @IsOptional()
  @IsInt()
  createdById: number;

  @ApiPropertyOptional({
    enum: ReturnReasonCode,
    example: ReturnReasonCode.FALLA_TECNICA,
    description: 'Codigo estructurado del motivo de la devolucion',
  })
  @IsOptional()
  @IsEnum(ReturnReasonCode)
  reasonCode?: ReturnReasonCode;

  @ApiPropertyOptional({
    example: 'Cliente devuelve por falla',
    description: 'Motivo general de la devolucion',
  })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiProperty({
    type: [CreateReturnItemDto],
    description: 'Items devueltos (minimo 1)',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateReturnItemDto)
  items: CreateReturnItemDto[];
}
