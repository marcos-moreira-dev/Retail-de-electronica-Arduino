import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  InventoryReasonCode,
  MovementType,
  PurchaseStatus,
  RoleName,
} from '@prisma/client';

class PurchaseSupplierDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Importadora Electronica' })
  name: string;

  @ApiPropertyOptional({ example: '0991234567', nullable: true })
  phone: string | null;
}

class PurchaseUserRoleDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ enum: RoleName, example: RoleName.BODEGA })
  name: RoleName;
}

class PurchaseCreatedByDto {
  @ApiProperty({ example: 2 })
  id: number;

  @ApiProperty({ example: 'Encargado de bodega' })
  name: string;

  @ApiProperty({ example: 'bodega' })
  username: string;

  @ApiProperty({ type: PurchaseUserRoleDto })
  role: PurchaseUserRoleDto;
}

class PurchaseItemListDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 10 })
  skuId: number;

  @ApiProperty({ example: 20 })
  quantity: number;

  @ApiProperty({ example: '12.50' })
  unitCost: string;
}

class PurchaseItemSkuCategoryDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Placas' })
  name: string;
}

class PurchaseItemSkuProductDto {
  @ApiProperty({ example: 2 })
  id: number;

  @ApiProperty({ example: 'Arduino Uno R3' })
  name: string;

  @ApiProperty({ type: PurchaseItemSkuCategoryDto })
  category: PurchaseItemSkuCategoryDto;
}

class PurchaseItemSkuDto {
  @ApiProperty({ example: 10 })
  id: number;

  @ApiProperty({ example: 'ARD-UNO-R3' })
  skuCode: string;

  @ApiProperty({ type: PurchaseItemSkuProductDto })
  product: PurchaseItemSkuProductDto;
}

class PurchaseItemDetailDto extends PurchaseItemListDto {
  @ApiProperty({ type: PurchaseItemSkuDto })
  sku: PurchaseItemSkuDto;
}

class PurchaseMovementDto {
  @ApiProperty({ example: 90 })
  id: number;

  @ApiProperty({ enum: MovementType, example: MovementType.ENTRADA })
  type: MovementType;

  @ApiProperty({ example: 10 })
  skuId: number;

  @ApiProperty({ example: 20 })
  quantity: number;

  @ApiProperty({ enum: InventoryReasonCode, example: InventoryReasonCode.RECEPCION_COMPRA })
  reasonCode: InventoryReasonCode;

  @ApiPropertyOptional({ example: 'Recepcion de compra', nullable: true })
  reason: string | null;
}

export class PurchaseListResponseDto {
  @ApiProperty({ example: 5 })
  id: number;

  @ApiProperty({ example: 1 })
  supplierId: number;

  @ApiProperty({ example: 2 })
  createdById: number;

  @ApiProperty({ enum: PurchaseStatus, example: PurchaseStatus.REGISTRADA })
  status: PurchaseStatus;

  @ApiPropertyOptional({ example: 'Compra semanal', nullable: true })
  notes: string | null;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  createdAt: string;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  updatedAt: string;

  @ApiPropertyOptional({
    example: '2026-03-07T10:00:00.000Z',
    format: 'date-time',
    nullable: true,
  })
  receivedAt: string | null;

  @ApiProperty({ type: PurchaseSupplierDto })
  supplier: PurchaseSupplierDto;

  @ApiProperty({ type: PurchaseCreatedByDto })
  createdBy: PurchaseCreatedByDto;

  @ApiProperty({ type: [PurchaseItemListDto] })
  items: PurchaseItemListDto[];
}

export class PurchaseDetailResponseDto extends PurchaseListResponseDto {
  @ApiProperty({ type: [PurchaseItemDetailDto] })
  declare items: PurchaseItemDetailDto[];

  @ApiProperty({ type: [PurchaseMovementDto] })
  movements: PurchaseMovementDto[];
}
