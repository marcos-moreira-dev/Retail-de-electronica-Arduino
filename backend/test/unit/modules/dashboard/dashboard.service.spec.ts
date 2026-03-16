import {
  MovementType,
  OrderChannel,
  OrderStatus,
  PaymentMethod,
  PurchaseStatus,
  ShippingStatus,
  ShippingType,
} from '@prisma/client';

import { DashboardService } from '../../../../src/modules/dashboard/application/dashboard.service';

describe('DashboardService', () => {
  const repository = {
    findClosedSales: jest.fn(),
    findOrders: jest.fn(),
    findPurchases: jest.fn(),
    findReturns: jest.fn(),
    groupInventoryBySkuAndType: jest.fn(),
    groupAdjustmentReasons: jest.fn(),
    findLastMovementBySku: jest.fn(),
    findActiveSkus: jest.fn(),
  };

  let service: DashboardService;

  beforeEach(() => {
    Object.values(repository).forEach((mockFn) => mockFn.mockReset());
    service = new DashboardService(repository as any);
  });

  it('builds admin summary with ticket stats, low stock and lead times', async () => {
    repository.findClosedSales.mockResolvedValue([
      {
        id: 1,
        customerId: 1,
        customer: { id: 1, fullName: 'Ana Torres' },
        order: { id: 10, channel: OrderChannel.WHATSAPP },
        items: [
          {
            quantity: 2,
            unitPrice: 5,
            discount: 0,
          },
        ],
        payments: [{ method: PaymentMethod.EFECTIVO, amount: 10 }],
        returns: [],
        createdAt: new Date('2026-03-01T10:00:00.000Z'),
        closedAt: new Date('2026-03-01T11:00:00.000Z'),
      },
      {
        id: 2,
        customerId: null,
        customer: null,
        order: null,
        items: [
          {
            quantity: 1,
            unitPrice: 20,
            discount: 5,
          },
        ],
        payments: [{ method: PaymentMethod.TARJETA, amount: 10 }],
        returns: [{ id: 5, reasonCode: 'FALLA_TECNICA' }],
        createdAt: new Date('2026-03-02T10:00:00.000Z'),
        closedAt: new Date('2026-03-02T11:30:00.000Z'),
      },
    ]);
    repository.findOrders.mockResolvedValue([
      {
        id: 10,
        channel: OrderChannel.WHATSAPP,
        status: OrderStatus.ENTREGADO,
        confirmedAt: new Date('2026-03-01T08:00:00.000Z'),
        deliveredAt: new Date('2026-03-01T20:00:00.000Z'),
        sale: { id: 1 },
      },
      {
        id: 11,
        channel: OrderChannel.MOSTRADOR,
        status: OrderStatus.CONFIRMADO,
        confirmedAt: new Date('2026-03-02T09:00:00.000Z'),
        deliveredAt: null,
        sale: null,
      },
    ]);
    repository.findPurchases.mockResolvedValue([
      {
        id: 30,
        status: PurchaseStatus.RECIBIDA,
        createdAt: new Date('2026-03-01T00:00:00.000Z'),
        receivedAt: new Date('2026-03-03T00:00:00.000Z'),
      },
      {
        id: 31,
        status: PurchaseStatus.REGISTRADA,
        createdAt: new Date('2026-03-02T00:00:00.000Z'),
        receivedAt: null,
      },
    ]);
    repository.findReturns.mockResolvedValue([{ id: 5 }]);
    repository.groupInventoryBySkuAndType.mockResolvedValue([
      { skuId: 100, type: MovementType.ENTRADA, _sum: { quantity: 5 } },
      { skuId: 101, type: MovementType.ENTRADA, _sum: { quantity: 1 } },
    ]);
    repository.findActiveSkus.mockResolvedValue([
      { id: 100, minStock: 2 },
      { id: 101, minStock: 2 },
    ]);

    const result = await service.summary({
      from: '2026-03-01',
      to: '2026-03-05',
    });

    expect(result.kpis).toMatchObject({
      totalRevenue: 25,
      totalCollected: 20,
      pendingBalance: 5,
      closedSales: 2,
      averageTicket: 12.5,
      medianTicket: 12.5,
      lowStockSkus: 1,
      pendingOrders: 1,
      pendingPurchases: 1,
      returnDocuments: 1,
      returnRatePct: 50,
    });
    expect(result.modes.paymentMethod.value).toBe(PaymentMethod.EFECTIVO);
    expect(result.leadTimes.purchaseReceptionHours.average).toBe(48);
    expect(result.leadTimes.deliveryHours.average).toBe(12);
  });

  it('builds inventory overview with stagnant sku and adjustment frequencies', async () => {
    repository.groupInventoryBySkuAndType.mockResolvedValue([
      { skuId: 100, type: MovementType.ENTRADA, _sum: { quantity: 10 } },
      { skuId: 100, type: MovementType.SALIDA, _sum: { quantity: 8 } },
      { skuId: 101, type: MovementType.ENTRADA, _sum: { quantity: 1 } },
    ]);
    repository.findActiveSkus.mockResolvedValue([
      {
        id: 100,
        skuCode: 'UNO-R3',
        productId: 50,
        minStock: 1,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        product: {
          name: 'Arduino Uno R3',
          categoryId: 1,
          category: {
            name: 'Placas',
          },
        },
      },
      {
        id: 101,
        skuCode: 'NANO-CLON',
        productId: 51,
        minStock: 2,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        product: {
          name: 'Arduino Nano compatible',
          categoryId: 1,
          category: {
            name: 'Placas',
          },
        },
      },
    ]);
    repository.findLastMovementBySku.mockResolvedValue([
      {
        skuId: 100,
        _max: {
          createdAt: new Date(),
        },
      },
      {
        skuId: 101,
        _max: {
          createdAt: new Date('2026-01-10T00:00:00.000Z'),
        },
      },
    ]);
    repository.groupAdjustmentReasons.mockResolvedValue([
      { reasonCode: 'AJUSTE_MANUAL', _count: { id: 3 } },
      { reasonCode: null, _count: { id: 1 } },
    ]);

    const result = await service.inventoryOverview({
      daysWithoutMovement: 30,
    });

    expect(result.stock.activeSkus).toBe(2);
    expect(result.stock.lowStockSkus).toBe(1);
    expect(result.stock.lowStockCategories).toEqual([
      {
        categoryName: 'Placas',
        count: 1,
        percentage: 100,
      },
    ]);
    expect(result.inactivity.thresholdDays).toBe(30);
    expect(result.inactivity.stagnantSkus[0]).toMatchObject({
      skuId: 101,
      skuCode: 'NANO-CLON',
    });
    expect(result.adjustments).toEqual([
      { reasonCode: 'AJUSTE_MANUAL', count: 3, percentage: 75 },
      { reasonCode: 'SIN_CODIGO', count: 1, percentage: 25 },
    ]);
  });

  it('builds order funnel with conversion and shipping mix', async () => {
    repository.findOrders.mockResolvedValue([
      {
        id: 10,
        channel: OrderChannel.WHATSAPP,
        status: OrderStatus.ENTREGADO,
        confirmedAt: new Date('2026-03-01T08:00:00.000Z'),
        deliveredAt: new Date('2026-03-01T20:00:00.000Z'),
        sale: { id: 1 },
        shipping: {
          type: ShippingType.ENVIO,
          status: ShippingStatus.ENTREGADO,
        },
      },
      {
        id: 11,
        channel: OrderChannel.MOSTRADOR,
        status: OrderStatus.CONFIRMADO,
        confirmedAt: new Date('2026-03-02T10:00:00.000Z'),
        deliveredAt: null,
        sale: null,
        shipping: {
          type: ShippingType.RETIRO,
          status: ShippingStatus.PENDIENTE,
        },
      },
    ]);

    const result = await service.ordersFunnel({
      from: '2026-03-01',
      to: '2026-03-05',
    });

    expect(result.totalOrders).toBe(2);
    expect(result.conversion).toEqual({
      ordersWithSale: 1,
      conversionRatePct: 50,
    });
    expect(result.deliveryLeadTimesHours).toMatchObject({
      sampleSize: 1,
      average: 12,
      median: 12,
    });
    expect(result.shippingMix).toEqual([
      { value: ShippingType.ENVIO, count: 1, percentage: 50 },
      { value: ShippingType.RETIRO, count: 1, percentage: 50 },
    ]);
  });

  it('builds dashboard alerts for low stock, stalled orders and pending purchases', async () => {
    repository.findOrders.mockResolvedValue([
      {
        id: 10,
        channel: OrderChannel.WHATSAPP,
        status: OrderStatus.CONFIRMADO,
        createdAt: new Date('2026-03-01T08:00:00.000Z'),
        confirmedAt: new Date('2026-03-01T08:00:00.000Z'),
      },
    ]);
    repository.findPurchases.mockResolvedValue([
      {
        id: 30,
        status: PurchaseStatus.REGISTRADA,
        createdAt: new Date('2026-03-01T00:00:00.000Z'),
        supplier: { name: 'Proveedor Demo' },
      },
    ]);
    repository.groupInventoryBySkuAndType.mockResolvedValue([
      { skuId: 100, type: MovementType.ENTRADA, _sum: { quantity: 2 } },
      { skuId: 100, type: MovementType.SALIDA, _sum: { quantity: 1 } },
    ]);
    repository.findActiveSkus.mockResolvedValue([
      {
        id: 100,
        skuCode: 'UNO-R3',
        minStock: 2,
        createdAt: new Date('2026-02-01T00:00:00.000Z'),
        product: {
          name: 'Arduino Uno R3',
          category: {
            name: 'Placas',
          },
        },
      },
    ]);
    repository.findLastMovementBySku.mockResolvedValue([
      {
        skuId: 100,
        _max: {
          createdAt: new Date('2026-03-01T12:00:00.000Z'),
        },
      },
    ]);

    const result = await service.alerts({
      pendingOrderHours: 1,
      pendingPurchaseDays: 1,
      lowStockMargin: 0,
    });

    expect(result.totals.total).toBe(3);
    expect(result.items.map((item) => item.type)).toEqual(
      expect.arrayContaining([
        'LOW_STOCK',
        'ORDER_STALLED',
        'PURCHASE_PENDING',
      ]),
    );
    expect(result.items.find((item) => item.type === 'LOW_STOCK')).toMatchObject({
      severity: 'critical',
      entityId: 100,
    });
  });
});
