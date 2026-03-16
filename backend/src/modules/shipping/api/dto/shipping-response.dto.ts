import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderChannel, OrderStatus, ShippingStatus, ShippingType } from '@prisma/client';

class ShippingOrderCustomerDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Juan Perez' })
  fullName: string;
}

class ShippingOrderItemDto {
  @ApiProperty({ example: 100 })
  id: number;

  @ApiProperty({ example: 10 })
  skuId: number;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiPropertyOptional({ example: '19.90', nullable: true })
  estimatedPrice: string | null;
}

class ShippingOrderSummaryDto {
  @ApiProperty({ example: 15 })
  id: number;

  @ApiPropertyOptional({ example: 'WEB-20260306-000701', nullable: true })
  publicCode: string | null;

  @ApiProperty({ enum: OrderChannel, example: OrderChannel.WHATSAPP })
  channel: OrderChannel;

  @ApiProperty({ enum: OrderStatus, example: OrderStatus.CONFIRMADO })
  status: OrderStatus;

  @ApiPropertyOptional({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
    nullable: true,
  })
  checkoutPlacedAt: string | null;

  @ApiPropertyOptional({ type: ShippingOrderCustomerDto, nullable: true })
  customer: ShippingOrderCustomerDto | null;

  @ApiProperty({ type: [ShippingOrderItemDto] })
  items: ShippingOrderItemDto[];
}

export class ShippingDetailResponseDto {
  @ApiProperty({ example: 3 })
  id: number;

  @ApiProperty({ example: 15 })
  orderId: number;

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

  @ApiProperty({ type: ShippingOrderSummaryDto })
  order: ShippingOrderSummaryDto;
}
