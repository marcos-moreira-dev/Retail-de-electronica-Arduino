import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderChannel, OrderStatus, ShippingStatus, ShippingType } from '@prisma/client';

class OrderCustomerResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Juan Perez' })
  fullName: string;

  @ApiPropertyOptional({ example: 'cliente@example.com', nullable: true })
  email: string | null;

  @ApiPropertyOptional({ example: '0991234567', nullable: true })
  phone: string | null;
}

class OrderShippingResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ enum: ShippingType, example: ShippingType.ENVIO })
  type: ShippingType;

  @ApiProperty({ enum: ShippingStatus, example: ShippingStatus.PENDIENTE })
  status: ShippingStatus;

  @ApiPropertyOptional({ example: 'Quito, La Magdalena', nullable: true })
  address: string | null;

  @ApiPropertyOptional({ example: 'Frente al parque central', nullable: true })
  reference: string | null;

  @ApiPropertyOptional({ example: '0991234567', nullable: true })
  contact: string | null;

  @ApiPropertyOptional({ example: 'cliente@example.com', nullable: true })
  contactEmail: string | null;

  @ApiPropertyOptional({
    example: 'Entrega hipotetica dentro de 6 a 24 horas en Guayaquil.',
    nullable: true,
  })
  estimatedDeliveryLabel: string | null;

  @ApiPropertyOptional({ example: 6, nullable: true })
  estimatedMinHours: number | null;

  @ApiPropertyOptional({ example: 24, nullable: true })
  estimatedMaxHours: number | null;
}

class OrderSaleSummaryDto {
  @ApiProperty({ example: 10 })
  id: number;

  @ApiProperty({ example: 'ABIERTA' })
  status: string;
}

class OrderItemListResponseDto {
  @ApiProperty({ example: 100 })
  id: number;

  @ApiProperty({ example: 10 })
  skuId: number;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiPropertyOptional({ example: '19.90', nullable: true })
  estimatedPrice: string | null;
}

class OrderItemSkuCategoryDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Placas' })
  name: string;
}

class OrderItemSkuProductDto {
  @ApiProperty({ example: 2 })
  id: number;

  @ApiProperty({ example: 'Arduino Uno R3' })
  name: string;

  @ApiProperty({ type: OrderItemSkuCategoryDto })
  category: OrderItemSkuCategoryDto;
}

class OrderItemSkuDto {
  @ApiProperty({ example: 10 })
  id: number;

  @ApiProperty({ example: 'ARD-UNO-R3' })
  skuCode: string;

  @ApiPropertyOptional({ example: 'Arduino', nullable: true })
  brand: string | null;

  @ApiPropertyOptional({ example: 'R3', nullable: true })
  version: string | null;

  @ApiProperty({ type: OrderItemSkuProductDto })
  product: OrderItemSkuProductDto;
}

class OrderItemDetailResponseDto extends OrderItemListResponseDto {
  @ApiProperty({ type: OrderItemSkuDto })
  sku: OrderItemSkuDto;
}

export class OrderListResponseDto {
  @ApiProperty({ example: 15 })
  id: number;

  @ApiPropertyOptional({ example: 1, nullable: true })
  customerId: number | null;

  @ApiPropertyOptional({ example: 'WEB-20260306-000701', nullable: true })
  publicCode: string | null;

  @ApiProperty({ enum: OrderChannel, example: OrderChannel.WHATSAPP })
  channel: OrderChannel;

  @ApiProperty({ enum: OrderStatus, example: OrderStatus.BORRADOR })
  status: OrderStatus;

  @ApiPropertyOptional({ example: 'Pedido por WhatsApp', nullable: true })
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
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
    nullable: true,
  })
  checkoutPlacedAt: string | null;

  @ApiPropertyOptional({
    example: '2026-03-06T23:30:00.000Z',
    format: 'date-time',
    nullable: true,
  })
  confirmedAt: string | null;

  @ApiPropertyOptional({
    example: '2026-03-07T08:15:00.000Z',
    format: 'date-time',
    nullable: true,
  })
  packedAt: string | null;

  @ApiPropertyOptional({
    example: '2026-03-07T09:15:00.000Z',
    format: 'date-time',
    nullable: true,
  })
  shippedAt: string | null;

  @ApiPropertyOptional({
    example: '2026-03-07T18:45:00.000Z',
    format: 'date-time',
    nullable: true,
  })
  deliveredAt: string | null;

  @ApiPropertyOptional({
    example: null,
    format: 'date-time',
    nullable: true,
  })
  cancelledAt: string | null;

  @ApiPropertyOptional({ type: OrderCustomerResponseDto, nullable: true })
  customer: OrderCustomerResponseDto | null;

  @ApiPropertyOptional({ type: OrderShippingResponseDto, nullable: true })
  shipping: OrderShippingResponseDto | null;

  @ApiPropertyOptional({ type: OrderSaleSummaryDto, nullable: true })
  sale: OrderSaleSummaryDto | null;

  @ApiProperty({ type: [OrderItemListResponseDto] })
  items: OrderItemListResponseDto[];
}

export class OrderDetailResponseDto extends OrderListResponseDto {
  @ApiProperty({ type: [OrderItemDetailResponseDto] })
  declare items: OrderItemDetailResponseDto[];
}
