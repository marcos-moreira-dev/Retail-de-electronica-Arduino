import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { OrderChannel, OrderStatus } from '@prisma/client';

class ReportDateRangeDto {
  @ApiPropertyOptional({ example: '2026-03-01', nullable: true })
  from: string | null;

  @ApiPropertyOptional({ example: '2026-03-06', nullable: true })
  to: string | null;
}

class SalesDailyItemDto {
  @ApiProperty({ example: '2026-03-06' })
  day: string;

  @ApiProperty({ example: 4 })
  totalSales: number;

  @ApiProperty({ example: 415.5 })
  itemsTotal: number;

  @ApiProperty({ example: 380.5 })
  paidTotal: number;
}

export class ReportSalesDailyResponseDto extends ReportDateRangeDto {
  @ApiProperty({ type: [SalesDailyItemDto] })
  items: SalesDailyItemDto[];
}

class SalesSummaryCustomerDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Juan Perez' })
  fullName: string;

  @ApiPropertyOptional({ example: '0991234567', nullable: true })
  phone: string | null;

  @ApiPropertyOptional({ example: 'juan@example.com', nullable: true })
  email: string | null;

  @ApiPropertyOptional({ example: '1712345678', nullable: true })
  cedulaRuc: string | null;
}

class SalesSummaryItemLineDto {
  @ApiProperty({ example: 10 })
  id: number;

  @ApiProperty({ example: 11 })
  skuId: number;

  @ApiPropertyOptional({ example: 'ARD-UNO-R3', nullable: true })
  skuCode: string | null;

  @ApiPropertyOptional({ example: 'Arduino Uno R3', nullable: true })
  productName: string | null;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: 19.9 })
  unitPrice: number;

  @ApiProperty({ example: 0 })
  discount: number;

  @ApiProperty({ example: 39.8 })
  lineTotal: number;
}

class SalesSummaryItemDto {
  @ApiProperty({ example: 20 })
  saleId: number;

  @ApiProperty({
    example: '2026-03-06T20:00:00.000Z',
    format: 'date-time',
  })
  createdAt: string;

  @ApiPropertyOptional({
    example: '2026-03-06T20:30:00.000Z',
    format: 'date-time',
    nullable: true,
  })
  closedAt: string | null;

  @ApiProperty({ example: 'CERRADA' })
  status: string;

  @ApiPropertyOptional({ type: SalesSummaryCustomerDto, nullable: true })
  customer: SalesSummaryCustomerDto | null;

  @ApiProperty({ type: Object, example: { id: 1, name: 'Administrador' } })
  createdBy: Record<string, unknown>;

  @ApiProperty({ example: 120.5 })
  itemsTotal: number;

  @ApiProperty({ example: 100.5 })
  paidTotal: number;

  @ApiProperty({ example: 20 })
  balance: number;

  @ApiProperty({ type: [SalesSummaryItemLineDto] })
  items: SalesSummaryItemLineDto[];
}

export class ReportSalesSummaryResponseDto extends ReportDateRangeDto {
  @ApiProperty({ type: [SalesSummaryItemDto] })
  items: SalesSummaryItemDto[];
}

class TopProductsItemDto {
  @ApiProperty({ example: 2 })
  productId: number;

  @ApiProperty({ example: 'Arduino Uno R3' })
  productName: string;

  @ApiProperty({ example: 10 })
  skuId: number;

  @ApiProperty({ example: 'ARD-UNO-R3' })
  skuCode: string;

  @ApiProperty({ example: 12 })
  unitsSold: number;

  @ApiProperty({ example: 238.8 })
  moneySold: number;
}

export class ReportTopProductsResponseDto extends ReportDateRangeDto {
  @ApiProperty({ example: 'units' })
  mode: 'units' | 'money';

  @ApiProperty({ example: 10 })
  limit: number;

  @ApiProperty({ type: [TopProductsItemDto] })
  items: TopProductsItemDto[];
}

class LowStockItemDto {
  @ApiProperty({ example: 10 })
  skuId: number;

  @ApiProperty({ example: 'ARD-UNO-R3' })
  skuCode: string;

  @ApiProperty({ example: 2 })
  productId: number;

  @ApiPropertyOptional({ example: 'Arduino Uno R3', nullable: true })
  productName: string | null;

  @ApiProperty({ example: 3 })
  currentStock: number;

  @ApiProperty({ example: 5 })
  minStock: number;

  @ApiProperty({ example: 5 })
  effectiveThreshold: number;
}

export class ReportLowStockResponseDto {
  @ApiPropertyOptional({ example: null, nullable: true })
  threshold: number | null;

  @ApiProperty({ example: 'sku.minStock' })
  mode: string;

  @ApiProperty({ type: [LowStockItemDto] })
  items: LowStockItemDto[];
}

class TopCustomersItemDto {
  @ApiProperty({ example: 1 })
  customerId: number;

  @ApiProperty({ example: 'Juan Perez' })
  fullName: string;

  @ApiPropertyOptional({ example: '0991234567', nullable: true })
  phone: string | null;

  @ApiProperty({ example: 3 })
  totalSales: number;

  @ApiProperty({ example: 240.5 })
  moneySpent: number;
}

export class ReportTopCustomersResponseDto extends ReportDateRangeDto {
  @ApiProperty({ example: 10 })
  limit: number;

  @ApiProperty({ type: [TopCustomersItemDto] })
  items: TopCustomersItemDto[];
}

class PendingOrderCustomerDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Juan Perez' })
  fullName: string;

  @ApiPropertyOptional({ example: '0991234567', nullable: true })
  phone: string | null;

  @ApiPropertyOptional({ example: 'juan@example.com', nullable: true })
  email: string | null;
}

class PendingOrderItemDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 10 })
  skuId: number;

  @ApiPropertyOptional({ example: 'ARD-UNO-R3', nullable: true })
  skuCode: string | null;

  @ApiPropertyOptional({ example: 'Arduino Uno R3', nullable: true })
  productName: string | null;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiPropertyOptional({ example: 19.9, nullable: true })
  estimatedPrice: number | null;
}

class PendingOrderShippingDto {
  @ApiProperty({ example: 3 })
  id: number;

  @ApiProperty({ example: 'ENVIO' })
  type: string;

  @ApiProperty({ example: 'PENDIENTE' })
  status: string;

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

class PendingOrderReportItemDto {
  @ApiProperty({ example: 15 })
  orderId: number;

  @ApiPropertyOptional({ example: 'WEB-20260306-000701', nullable: true })
  publicCode: string | null;

  @ApiProperty({ enum: OrderChannel, example: OrderChannel.WHATSAPP })
  channel: OrderChannel;

  @ApiProperty({ enum: OrderStatus, example: OrderStatus.CONFIRMADO })
  status: OrderStatus;

  @ApiProperty({
    example: '2026-03-06T20:00:00.000Z',
    format: 'date-time',
  })
  createdAt: string;

  @ApiProperty({
    example: '2026-03-06T21:00:00.000Z',
    format: 'date-time',
  })
  updatedAt: string;

  @ApiPropertyOptional({
    example: '2026-03-06T20:15:00.000Z',
    format: 'date-time',
    nullable: true,
  })
  checkoutPlacedAt: string | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  confirmedAt: string | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  packedAt: string | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  shippedAt: string | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  deliveredAt: string | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  cancelledAt: string | null;

  @ApiPropertyOptional({ type: PendingOrderCustomerDto, nullable: true })
  customer: PendingOrderCustomerDto | null;

  @ApiPropertyOptional({ example: 'Pedido via WhatsApp', nullable: true })
  notes: string | null;

  @ApiProperty({ example: 2 })
  itemsCount: number;

  @ApiProperty({ type: [PendingOrderItemDto] })
  items: PendingOrderItemDto[];

  @ApiPropertyOptional({ type: PendingOrderShippingDto, nullable: true })
  shipping: PendingOrderShippingDto | null;
}

export class ReportPendingOrdersResponseDto {
  @ApiProperty({ enum: OrderChannel, example: OrderChannel.WHATSAPP })
  channel: OrderChannel;

  @ApiProperty({ type: [String], example: ['CONFIRMADO', 'EMPACADO', 'ENVIADO'] })
  statuses: OrderStatus[];

  @ApiProperty({ example: 4 })
  total: number;

  @ApiProperty({ type: [PendingOrderReportItemDto] })
  items: PendingOrderReportItemDto[];
}
