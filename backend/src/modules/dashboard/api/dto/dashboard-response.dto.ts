import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  OrderChannel,
  OrderStatus,
} from '@prisma/client';

class DateRangeDto {
  @ApiPropertyOptional({ example: '2026-03-01' })
  from: string | null;

  @ApiPropertyOptional({ example: '2026-03-06' })
  to: string | null;
}

class ModeSummaryStringDto {
  @ApiPropertyOptional({ example: 'EFECTIVO', nullable: true })
  value: string | null;

  @ApiProperty({ example: 10 })
  frequency: number;

  @ApiProperty({ type: [String], example: ['EFECTIVO'] })
  ties: string[];
}

class FrequencyItemStringDto {
  @ApiProperty({ example: 'WHATSAPP' })
  value: string;

  @ApiProperty({ example: 8 })
  count: number;

  @ApiProperty({ example: 61.54 })
  percentage: number;
}

class DashboardSummaryKpisDto {
  @ApiProperty({ example: 1520.25 })
  totalRevenue: number;

  @ApiProperty({ example: 1200 })
  totalCollected: number;

  @ApiProperty({ example: 320.25 })
  pendingBalance: number;

  @ApiProperty({ example: 12 })
  closedSales: number;

  @ApiPropertyOptional({ example: 126.69, nullable: true })
  averageTicket: number | null;

  @ApiPropertyOptional({ example: 98.5, nullable: true })
  medianTicket: number | null;

  @ApiPropertyOptional({ example: 45.2, nullable: true })
  ticketStdDev: number | null;

  @ApiProperty({ example: 18 })
  totalOrders: number;

  @ApiProperty({ example: 4 })
  webOrders: number;

  @ApiProperty({ example: 5 })
  pendingOrders: number;

  @ApiProperty({ example: 2 })
  pendingWebOrders: number;

  @ApiProperty({ example: 2 })
  pendingPurchases: number;

  @ApiProperty({ example: 4 })
  lowStockSkus: number;

  @ApiProperty({ example: 1 })
  returnDocuments: number;

  @ApiProperty({ example: 8.33 })
  returnRatePct: number;
}

class DashboardLeadTimeValueDto {
  @ApiPropertyOptional({ example: 24, nullable: true })
  average: number | null;

  @ApiPropertyOptional({ example: 18, nullable: true })
  median: number | null;
}

class DashboardLeadTimesDto {
  @ApiProperty({ type: DashboardLeadTimeValueDto })
  purchaseReceptionHours: DashboardLeadTimeValueDto;

  @ApiProperty({ type: DashboardLeadTimeValueDto })
  deliveryHours: DashboardLeadTimeValueDto;
}

export class DashboardSummaryResponseDto {
  @ApiProperty({ type: DateRangeDto })
  range: DateRangeDto;

  @ApiProperty({ type: DashboardSummaryKpisDto })
  kpis: DashboardSummaryKpisDto;

  @ApiProperty({
    type: Object,
    example: {
      paymentMethod: { value: 'EFECTIVO', frequency: 8, ties: ['EFECTIVO'] },
      orderChannel: { value: 'WHATSAPP', frequency: 10, ties: ['WHATSAPP'] },
    },
  })
  modes: {
    paymentMethod: ModeSummaryStringDto;
    orderChannel: ModeSummaryStringDto;
  };

  @ApiProperty({ type: DashboardLeadTimesDto })
  leadTimes: DashboardLeadTimesDto;
}

class SalesSeriesPointDto {
  @ApiProperty({ example: '2026-03-06' })
  day: string;

  @ApiProperty({ example: 4 })
  closedSales: number;

  @ApiProperty({ example: 415.5 })
  totalRevenue: number;

  @ApiProperty({ example: 103.88 })
  averageTicket: number;
}

export class DashboardSalesSeriesResponseDto {
  @ApiProperty({ type: DateRangeDto })
  range: DateRangeDto;

  @ApiProperty({
    type: Object,
    example: {
      closedSales: 12,
      totalRevenue: 1520.25,
      averageTicket: 126.69,
      medianTicket: 98.5,
      ticketStdDev: 45.2,
      paymentMethodMode: { value: 'EFECTIVO', frequency: 8, ties: ['EFECTIVO'] },
    },
  })
  summary: Record<string, unknown>;

  @ApiProperty({
    type: Object,
    example: {
      channels: [{ value: 'WHATSAPP', count: 7, percentage: 58.33 }],
      paymentMethods: [{ value: 'EFECTIVO', count: 8, percentage: 66.67 }],
    },
  })
  distributions: {
    channels: FrequencyItemStringDto[];
    paymentMethods: FrequencyItemStringDto[];
  };

  @ApiProperty({ type: [SalesSeriesPointDto] })
  series: SalesSeriesPointDto[];
}

class InventoryLowStockCategoryDto {
  @ApiProperty({ example: 'Sensores' })
  categoryName: string;

  @ApiProperty({ example: 3 })
  count: number;

  @ApiProperty({ example: 60 })
  percentage: number;
}

class InventoryOverviewItemDto {
  @ApiProperty({ example: 1 })
  skuId: number;

  @ApiProperty({ example: 'ARD-UNO-R3' })
  skuCode: string;

  @ApiProperty({ example: 2 })
  productId: number;

  @ApiProperty({ example: 'Arduino Uno R3' })
  productName: string;

  @ApiProperty({ example: 4 })
  categoryId: number;

  @ApiProperty({ example: 'Placas' })
  categoryName: string;

  @ApiProperty({ example: 8 })
  currentStock: number;

  @ApiProperty({ example: 5 })
  minStock: number;

  @ApiProperty({ example: false })
  belowMinStock: boolean;

  @ApiPropertyOptional({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
    nullable: true,
  })
  lastMovementAt: string | null;

  @ApiProperty({ example: 12.5 })
  daysWithoutMovement: number;
}

export class DashboardInventoryOverviewResponseDto {
  @ApiProperty({ type: DateRangeDto })
  range: DateRangeDto;

  @ApiProperty({
    type: Object,
    example: {
      activeSkus: 30,
      lowStockSkus: 4,
      lowStockCategories: [
        { categoryName: 'Placas', count: 2, percentage: 50 },
      ],
      lowStockItems: [],
    },
  })
  stock: {
    activeSkus: number;
    lowStockSkus: number;
    lowStockCategories: InventoryLowStockCategoryDto[];
    lowStockItems: InventoryOverviewItemDto[];
  };

  @ApiProperty({
    type: Object,
    example: {
      thresholdDays: 30,
      averageDaysWithoutMovement: 12.4,
      medianDaysWithoutMovement: 8,
      stdDevDaysWithoutMovement: 14.5,
      stagnantSkus: [],
    },
  })
  inactivity: Record<string, unknown>;

  @ApiProperty({
    type: [Object],
    example: [
      { reasonCode: 'AJUSTE_MANUAL', count: 3, percentage: 50 },
    ],
  })
  adjustments: Array<{
    reasonCode: string;
    count: number;
    percentage: number;
  }>;
}

export class DashboardOrdersFunnelResponseDto {
  @ApiProperty({ type: DateRangeDto })
  range: DateRangeDto;

  @ApiProperty({ example: 18 })
  totalOrders: number;

  @ApiProperty({ type: [FrequencyItemStringDto] })
  statusDistribution: FrequencyItemStringDto[];

  @ApiProperty({ type: [FrequencyItemStringDto] })
  channelDistribution: FrequencyItemStringDto[];

  @ApiProperty({
    type: [Object],
    example: [
      {
        channel: 'WHATSAPP',
        statuses: {
          BORRADOR: 1,
          CONFIRMADO: 2,
          EMPACADO: 1,
          ENVIADO: 1,
          ENTREGADO: 2,
          CANCELADO: 0,
        },
      },
    ],
  })
  channelStatusMatrix: Array<{
    channel: OrderChannel;
    statuses: Record<OrderStatus, number>;
  }>;

  @ApiProperty({ type: [FrequencyItemStringDto] })
  shippingMix: FrequencyItemStringDto[];

  @ApiProperty({
    type: Object,
    example: {
      ordersWithSale: 10,
      conversionRatePct: 55.56,
      averageDeliveryHours: 8,
      medianDeliveryHours: 6,
    },
  })
  summary: Record<string, unknown>;
}

export class DashboardCustomersOverviewResponseDto {
  @ApiProperty({ type: DateRangeDto })
  range: DateRangeDto;

  @ApiProperty({
    type: Object,
    example: {
      customersWithSales: 6,
      repeatCustomers: 2,
      averageSpend: 120.5,
      medianSpend: 95,
      spendStdDev: 40.1,
    },
  })
  summary: Record<string, number | null>;

  @ApiProperty({
    type: [Object],
    example: [
      {
        customerId: 1,
        customerName: 'Juan Perez',
        totalSales: 3,
        moneySpent: 240.5,
        averageTicket: 80.17,
      },
    ],
  })
  topCustomers: Array<Record<string, unknown>>;
}

class DashboardAlertThresholdsDto {
  @ApiProperty({ example: 24 })
  pendingOrderHours: number;

  @ApiProperty({ example: 3 })
  pendingPurchaseDays: number;

  @ApiProperty({ example: 0 })
  lowStockMargin: number;
}

class DashboardAlertTotalsDto {
  @ApiProperty({ example: 5 })
  total: number;

  @ApiProperty({ example: 2 })
  critical: number;

  @ApiProperty({ example: 2 })
  warning: number;

  @ApiProperty({ example: 1 })
  info: number;
}

class DashboardAlertItemDto {
  @ApiProperty({
    enum: ['LOW_STOCK', 'ORDER_STALLED', 'PURCHASE_PENDING'],
    example: 'LOW_STOCK',
  })
  type: 'LOW_STOCK' | 'ORDER_STALLED' | 'PURCHASE_PENDING';

  @ApiProperty({
    enum: ['critical', 'warning', 'info'],
    example: 'critical',
  })
  severity: 'critical' | 'warning' | 'info';

  @ApiProperty({
    enum: ['sku', 'order', 'purchase'],
    example: 'sku',
  })
  entityType: 'sku' | 'order' | 'purchase';

  @ApiProperty({ example: 14 })
  entityId: number;

  @ApiProperty({ example: 'SKU ARD-UNO-R3 en umbral operativo' })
  title: string;

  @ApiProperty({ example: 'Arduino Uno R3 tiene stock 3 con minimo 5.' })
  summary: string;

  @ApiProperty({
    example: '2026-03-06T22:30:00.000Z',
    format: 'date-time',
  })
  occurredAt: string;

  @ApiProperty({
    type: Object,
    additionalProperties: {
      oneOf: [{ type: 'number' }, { type: 'string' }, { type: 'null' }],
    },
    example: {
      currentStock: 3,
      minStock: 5,
      category: 'Placas',
    },
  })
  metrics: Record<string, number | string | null>;
}

export class DashboardAlertsResponseDto {
  @ApiProperty({ type: DashboardAlertThresholdsDto })
  thresholds: DashboardAlertThresholdsDto;

  @ApiProperty({ type: DashboardAlertTotalsDto })
  totals: DashboardAlertTotalsDto;

  @ApiProperty({ type: [DashboardAlertItemDto] })
  items: DashboardAlertItemDto[];
}
