import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { InventoryReasonCode, MovementType, RoleName } from '@prisma/client';

class InventoryCategoryDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Placas' })
  name: string;
}

class InventoryProductDto {
  @ApiProperty({ example: 2 })
  id: number;

  @ApiProperty({ example: 'Arduino Uno R3' })
  name: string;

  @ApiProperty({ type: InventoryCategoryDto })
  category: InventoryCategoryDto;
}

class InventorySkuReferenceDto {
  @ApiProperty({ example: 10 })
  id: number;

  @ApiProperty({ example: 'ARD-UNO-R3' })
  skuCode: string;

  @ApiProperty({ type: InventoryProductDto })
  product: InventoryProductDto;
}

class InventoryCreatedByDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Administrador principal' })
  name: string;

  @ApiProperty({ example: 'admin' })
  username: string;

  @ApiPropertyOptional({ enum: RoleName, example: RoleName.ADMIN, nullable: true })
  role?: RoleName | null;
}

export class InventoryStockItemResponseDto {
  @ApiProperty({ example: 10 })
  skuId: number;

  @ApiProperty({ example: 'ARD-UNO-R3' })
  skuCode: string;

  @ApiPropertyOptional({ example: 'Arduino', nullable: true })
  brand: string | null;

  @ApiPropertyOptional({ example: 'R3', nullable: true })
  version: string | null;

  @ApiProperty({ example: true })
  isOriginal: boolean;

  @ApiPropertyOptional({ example: '19.90', nullable: true })
  referencePrice: string | null;

  @ApiProperty({ example: 5 })
  minStock: number;

  @ApiProperty({ example: false })
  belowMinStock: boolean;

  @ApiProperty({ type: InventoryProductDto })
  product: InventoryProductDto;

  @ApiProperty({ example: 8 })
  stock: number;
}

export class InventoryMovementResponseDto {
  @ApiProperty({ example: 100 })
  id: number;

  @ApiProperty({ example: 10 })
  skuId: number;

  @ApiProperty({ enum: MovementType, example: MovementType.AJUSTE })
  type: MovementType;

  @ApiProperty({ example: -2 })
  quantity: number;

  @ApiPropertyOptional({ example: 'Reconteo fisico', nullable: true })
  reason: string | null;

  @ApiPropertyOptional({
    enum: InventoryReasonCode,
    example: InventoryReasonCode.AJUSTE_MANUAL,
    nullable: true,
  })
  reasonCode: InventoryReasonCode | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  purchaseId: number | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  saleId: number | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  returnId: number | null;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  createdAt: string;

  @ApiPropertyOptional({ type: InventoryCreatedByDto, nullable: true })
  createdBy: InventoryCreatedByDto | null;

  @ApiProperty({ type: InventorySkuReferenceDto })
  sku: InventorySkuReferenceDto;
}
