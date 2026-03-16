import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderStatus, ShippingStatus, ShippingType } from '@prisma/client';

class StorefrontOrderCustomerDto {
  @ApiProperty({ example: 10 })
  id: number;

  @ApiProperty({ example: 'Marcos Moreira' })
  fullName: string;

  @ApiPropertyOptional({ example: 'marcos@example.com', nullable: true })
  email: string | null;

  @ApiPropertyOptional({ example: '0999999999', nullable: true })
  phone: string | null;
}

class StorefrontOrderDeliveryEstimateDto {
  @ApiProperty({ enum: ShippingType, example: ShippingType.ENVIO })
  shippingType: ShippingType;

  @ApiProperty({ example: 'Entrega hipotetica dentro de 6 a 24 horas en Guayaquil.' })
  label: string;

  @ApiProperty({ example: 6 })
  minHours: number;

  @ApiProperty({ example: 24 })
  maxHours: number;
}

class StorefrontOrderShippingDto {
  @ApiProperty({ enum: ShippingType, example: ShippingType.ENVIO })
  type: ShippingType;

  @ApiProperty({ enum: ShippingStatus, example: ShippingStatus.PENDIENTE })
  status: ShippingStatus;

  @ApiPropertyOptional({ example: 'Guayaquil, Alborada etapa 3', nullable: true })
  address: string | null;

  @ApiPropertyOptional({ example: 'Casa esquinera', nullable: true })
  reference: string | null;

  @ApiPropertyOptional({ example: '0999999999', nullable: true })
  contact: string | null;

  @ApiPropertyOptional({ example: 'marcos@example.com', nullable: true })
  contactEmail: string | null;

  @ApiProperty({ type: StorefrontOrderDeliveryEstimateDto })
  estimatedDelivery: StorefrontOrderDeliveryEstimateDto;
}

class StorefrontOrderTimelineItemDto {
  @ApiProperty({ example: 'confirmed' })
  key: string;

  @ApiProperty({ example: 'Pedido confirmado' })
  label: string;

  @ApiProperty({ example: true })
  completed: boolean;

  @ApiPropertyOptional({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
    nullable: true,
  })
  occurredAt: string | null;
}

class StorefrontOrderItemDto {
  @ApiProperty({ example: 100 })
  skuId: number;

  @ApiProperty({ example: 'HC-SR04-ORIG' })
  skuCode: string;

  @ApiProperty({ example: 'Sensor ultrasónico HC-SR04' })
  productName: string;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiPropertyOptional({ example: '3.50', nullable: true })
  estimatedPrice: string | null;

  @ApiPropertyOptional({ example: '7.00', nullable: true })
  subtotal: string | null;
}

class StorefrontOrderTotalsDto {
  @ApiProperty({ example: '9.80' })
  subtotal: string;

  @ApiProperty({ example: '0.00' })
  shippingCost: string;

  @ApiProperty({ example: '9.80' })
  total: string;
}

export class StorefrontOrderResponseDto {
  @ApiProperty({ example: 701 })
  id: number;

  @ApiProperty({ example: 'WEB-20260306-000701' })
  publicCode: string;

  @ApiProperty({ example: 'WEB' })
  channel: 'WEB';

  @ApiProperty({ enum: OrderStatus, example: OrderStatus.CONFIRMADO })
  status: OrderStatus;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  createdAt: string;

  @ApiPropertyOptional({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
    nullable: true,
  })
  checkoutPlacedAt: string | null;

  @ApiPropertyOptional({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
    nullable: true,
  })
  confirmedAt: string | null;

  @ApiPropertyOptional({
    example: null,
    format: 'date-time',
    nullable: true,
  })
  packedAt: string | null;

  @ApiPropertyOptional({
    example: null,
    format: 'date-time',
    nullable: true,
  })
  shippedAt: string | null;

  @ApiPropertyOptional({
    example: null,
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

  @ApiPropertyOptional({ example: 'Entregar en horario de oficina', nullable: true })
  notes: string | null;

  @ApiProperty({ type: StorefrontOrderCustomerDto })
  customer: StorefrontOrderCustomerDto;

  @ApiProperty({ type: StorefrontOrderShippingDto })
  shipping: StorefrontOrderShippingDto;

  @ApiProperty({ type: [StorefrontOrderItemDto] })
  items: StorefrontOrderItemDto[];

  @ApiProperty({ type: StorefrontOrderTotalsDto })
  totals: StorefrontOrderTotalsDto;

  @ApiProperty({ type: [StorefrontOrderTimelineItemDto] })
  timeline: StorefrontOrderTimelineItemDto[];

  @ApiProperty({ example: '/api/v1/storefront/orders/WEB-20260306-000701/download' })
  downloadUrl: string;

  @ApiProperty({
    example: '/api/v1/storefront/orders/WEB-20260306-000701/download.pdf',
  })
  pdfDownloadUrl: string;
}

export class StorefrontOrderTrackingResponseDto {
  @ApiProperty({ example: 'WEB-20260306-000701' })
  publicCode: string;

  @ApiProperty({ enum: OrderStatus, example: OrderStatus.CONFIRMADO })
  status: OrderStatus;

  @ApiProperty({ type: StorefrontOrderShippingDto })
  shipping: StorefrontOrderShippingDto;

  @ApiProperty({ type: [StorefrontOrderTimelineItemDto] })
  timeline: StorefrontOrderTimelineItemDto[];
}
