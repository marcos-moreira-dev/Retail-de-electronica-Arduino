import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  InventoryReasonCode,
  MovementType,
  ReturnCondition,
  ReturnReasonCode,
  RoleName,
  SaleStatus,
} from '@prisma/client';

class ReturnSaleSummaryDto {
  @ApiProperty({ example: 20 })
  id: number;

  @ApiProperty({ enum: SaleStatus, example: SaleStatus.CERRADA })
  status: SaleStatus;
}

class ReturnCreatedByRoleDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ enum: RoleName, example: RoleName.VENDEDOR })
  name: RoleName;
}

class ReturnCreatedByDto {
  @ApiProperty({ example: 3 })
  id: number;

  @ApiProperty({ example: 'Vendedor principal' })
  name: string;

  @ApiProperty({ example: 'vendedor' })
  username: string;

  @ApiProperty({ type: ReturnCreatedByRoleDto })
  role: ReturnCreatedByRoleDto;
}

class ReturnItemListDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 10 })
  skuId: number;

  @ApiProperty({ example: 1 })
  quantity: number;

  @ApiProperty({ enum: ReturnCondition, example: ReturnCondition.NUEVO })
  condition: ReturnCondition;
}

class ReturnItemSkuCategoryDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Placas' })
  name: string;
}

class ReturnItemSkuProductDto {
  @ApiProperty({ example: 2 })
  id: number;

  @ApiProperty({ example: 'Arduino Uno R3' })
  name: string;

  @ApiProperty({ type: ReturnItemSkuCategoryDto })
  category: ReturnItemSkuCategoryDto;
}

class ReturnItemSkuDto {
  @ApiProperty({ example: 10 })
  id: number;

  @ApiProperty({ example: 'ARD-UNO-R3' })
  skuCode: string;

  @ApiProperty({ type: ReturnItemSkuProductDto })
  product: ReturnItemSkuProductDto;
}

class ReturnItemDetailDto extends ReturnItemListDto {
  @ApiProperty({ type: ReturnItemSkuDto })
  sku: ReturnItemSkuDto;
}

class ReturnMovementDto {
  @ApiProperty({ example: 120 })
  id: number;

  @ApiProperty({ enum: MovementType, example: MovementType.DEVOLUCION })
  type: MovementType;

  @ApiProperty({ example: 10 })
  skuId: number;

  @ApiProperty({ example: 1 })
  quantity: number;

  @ApiProperty({ enum: InventoryReasonCode, example: InventoryReasonCode.DEVOLUCION_CLIENTE })
  reasonCode: InventoryReasonCode;

  @ApiPropertyOptional({ example: 'Devolucion de cliente', nullable: true })
  reason: string | null;
}

export class ReturnListResponseDto {
  @ApiProperty({ example: 5 })
  id: number;

  @ApiProperty({ example: 20 })
  saleId: number;

  @ApiProperty({ example: 3 })
  createdById: number;

  @ApiProperty({ enum: ReturnReasonCode, example: ReturnReasonCode.OTRO })
  reasonCode: ReturnReasonCode;

  @ApiPropertyOptional({ example: 'Producto en mal estado', nullable: true })
  reason: string | null;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  createdAt: string;

  @ApiProperty({ type: ReturnCreatedByDto })
  createdBy: ReturnCreatedByDto;

  @ApiProperty({ type: [ReturnItemListDto] })
  items: ReturnItemListDto[];
}

export class ReturnDetailResponseDto extends ReturnListResponseDto {
  @ApiProperty({ type: ReturnSaleSummaryDto })
  sale: ReturnSaleSummaryDto;

  @ApiProperty({ type: [ReturnItemDetailDto] })
  declare items: ReturnItemDetailDto[];

  @ApiProperty({ type: [ReturnMovementDto] })
  movements: ReturnMovementDto[];
}
