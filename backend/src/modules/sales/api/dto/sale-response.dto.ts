import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  InventoryReasonCode,
  MovementType,
  PaymentMethod,
  RoleName,
  SaleStatus,
} from '@prisma/client';

class SaleCustomerResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Juan Perez' })
  fullName: string;

  @ApiPropertyOptional({ example: '0991234567', nullable: true })
  phone: string | null;
}

class SaleOrderResponseDto {
  @ApiProperty({ example: 15 })
  id: number;

  @ApiProperty({ example: 'WHATSAPP' })
  channel: string;
}

class SaleUserRoleDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ enum: RoleName, example: RoleName.ADMIN })
  name: RoleName;
}

class SaleCreatedByDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Administrador principal' })
  name: string;

  @ApiProperty({ example: 'admin' })
  username: string;

  @ApiProperty({ type: SaleUserRoleDto })
  role: SaleUserRoleDto;
}

export class SaleItemListResponseDto {
  @ApiProperty({ example: 100 })
  id: number;

  @ApiProperty({ example: 10 })
  skuId: number;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: '19.90' })
  unitPrice: string;

  @ApiProperty({ example: '0.00' })
  discount: string;
}

class SaleItemSkuCategoryDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Placas' })
  name: string;
}

class SaleItemSkuProductDto {
  @ApiProperty({ example: 2 })
  id: number;

  @ApiProperty({ example: 'Arduino Uno R3' })
  name: string;

  @ApiProperty({ type: SaleItemSkuCategoryDto })
  category: SaleItemSkuCategoryDto;
}

class SaleItemSkuDto {
  @ApiProperty({ example: 10 })
  id: number;

  @ApiProperty({ example: 'ARD-UNO-R3' })
  skuCode: string;

  @ApiPropertyOptional({ example: 'Arduino', nullable: true })
  brand: string | null;

  @ApiPropertyOptional({ example: 'R3', nullable: true })
  version: string | null;

  @ApiProperty({ type: SaleItemSkuProductDto })
  product: SaleItemSkuProductDto;
}

class SaleItemDetailResponseDto extends SaleItemListResponseDto {
  @ApiProperty({ type: SaleItemSkuDto })
  sku: SaleItemSkuDto;
}

export class SalePaymentResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.EFECTIVO })
  method: PaymentMethod;

  @ApiProperty({ example: '39.80' })
  amount: string;

  @ApiPropertyOptional({ example: 'Ref-001', nullable: true })
  reference: string | null;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  createdAt: string;
}

class SaleMovementCreatedByDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Administrador principal' })
  name: string;

  @ApiProperty({ example: 'admin' })
  username: string;
}

class SaleMovementResponseDto {
  @ApiProperty({ example: 50 })
  id: number;

  @ApiProperty({ example: 10 })
  skuId: number;

  @ApiProperty({ enum: MovementType, example: MovementType.SALIDA })
  type: MovementType;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiPropertyOptional({ example: 'Venta cerrada', nullable: true })
  reason: string | null;

  @ApiProperty({ enum: InventoryReasonCode, example: InventoryReasonCode.CIERRE_VENTA })
  reasonCode: InventoryReasonCode;

  @ApiProperty({
    example: '2026-03-06T22:45:00.000Z',
    format: 'date-time',
  })
  createdAt: string;

  @ApiPropertyOptional({ type: SaleMovementCreatedByDto, nullable: true })
  createdBy: SaleMovementCreatedByDto | null;
}

class SaleReturnSummaryDto {
  @ApiProperty({ example: 5 })
  id: number;

  @ApiProperty({ example: 'DEVOLUCION_CLIENTE' })
  reasonCode: string;
}

export class SaleListResponseDto {
  @ApiProperty({ example: 20 })
  id: number;

  @ApiPropertyOptional({ example: 1, nullable: true })
  customerId: number | null;

  @ApiPropertyOptional({ example: 15, nullable: true })
  orderId: number | null;

  @ApiProperty({ example: 1 })
  createdById: number;

  @ApiProperty({ enum: SaleStatus, example: SaleStatus.ABIERTA })
  status: SaleStatus;

  @ApiPropertyOptional({ example: 'Venta mostrador', nullable: true })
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
    example: '2026-03-06T22:45:00.000Z',
    format: 'date-time',
    nullable: true,
  })
  closedAt: string | null;

  @ApiPropertyOptional({ type: SaleCustomerResponseDto, nullable: true })
  customer: SaleCustomerResponseDto | null;

  @ApiPropertyOptional({ type: SaleOrderResponseDto, nullable: true })
  order: SaleOrderResponseDto | null;

  @ApiProperty({ type: SaleCreatedByDto })
  createdBy: SaleCreatedByDto;

  @ApiProperty({ type: [SaleItemListResponseDto] })
  items: SaleItemListResponseDto[];

  @ApiProperty({ type: [SalePaymentResponseDto] })
  payments: SalePaymentResponseDto[];
}

export class SaleDetailResponseDto extends SaleListResponseDto {
  @ApiProperty({ type: [SaleItemDetailResponseDto] })
  declare items: SaleItemDetailResponseDto[];

  @ApiProperty({ type: [SaleMovementResponseDto] })
  movements: SaleMovementResponseDto[];

  @ApiProperty({ type: [SaleReturnSummaryDto] })
  returns: SaleReturnSummaryDto[];
}
