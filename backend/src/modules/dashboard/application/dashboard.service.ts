import { Injectable } from '@nestjs/common';
import {
  MovementType,
  OrderChannel,
  OrderStatus,
  PaymentMethod,
  PurchaseStatus,
  ShippingType,
} from '@prisma/client';

import {
  buildDateRangeWhere,
  dayKeyUTC,
  daysBetween,
  hoursBetween,
} from '../../shared/application/date-range.util';
import {
  mean,
  median,
  modeSummary,
  round2,
  standardDeviation,
  toFrequencyItems,
} from '../../shared/application/statistics.util';
import { DashboardRepository } from '../infrastructure/dashboard.repository';

function signedQuantity(type: MovementType, quantity: number) {
  switch (type) {
    case MovementType.ENTRADA:
      return +quantity;
    case MovementType.DEVOLUCION:
      return +quantity;
    case MovementType.SALIDA:
      return -quantity;
    case MovementType.AJUSTE:
      return quantity;
    default:
      return quantity;
  }
}

@Injectable()
/**
 * Construye el tablero ejecutivo del admin a partir de ventas, pedidos, compras, devoluciones e
 * inventario real. Su trabajo no es solo devolver numeros: consolida la lectura operativa del
 * negocio para que el frontend no tenga que reinterpretar reglas como "pedido pendiente",
 * "stock bajo" o "lead time" en varias pantallas distintas.
 */
export class DashboardService {
  constructor(private readonly dashboardRepository: DashboardRepository) {}

  private buildDateWhere(from?: string, to?: string) {
    return buildDateRangeWhere({ from, to, label: 'dashboard date' });
  }

  private saleTotal(sale: {
    items: Array<{ quantity: number; unitPrice: unknown; discount: unknown }>;
  }) {
    return round2(
      sale.items.reduce(
        (acc, item) =>
          acc +
          item.quantity * Number(item.unitPrice) -
          Number(item.discount ?? 0),
        0,
      ),
    );
  }

  private paidTotal(sale: { payments: Array<{ amount: unknown }> }) {
    return round2(
      sale.payments.reduce((acc, payment) => acc + Number(payment.amount), 0),
    );
  }

  private saleChannel(sale: { order: { channel: OrderChannel } | null }) {
    return sale.order?.channel ?? OrderChannel.MOSTRADOR;
  }

  private buildStockMap(
    grouped: Array<{
      skuId: number;
      type: MovementType;
      _sum: { quantity: number | null };
    }>,
  ) {
    const stockMap = new Map<number, number>();

    for (const row of grouped) {
      const quantity = row._sum.quantity ?? 0;
      const signed = signedQuantity(row.type, quantity);
      stockMap.set(row.skuId, (stockMap.get(row.skuId) ?? 0) + signed);
    }

    return stockMap;
  }

  private roundStat(value: number | null) {
    return value === null ? null : round2(value);
  }

  /**
   * Resume el periodo pedido con KPIs de caja, demanda, backlog y tiempos operativos. Esta salida
   * actua como vista de lectura del negocio, por eso mezcla estadistica simple con reglas de
   * dominio ya fijadas: ventas cerradas, compras recibidas, pedidos pendientes y stock calculado.
   */
  async summary(params: { from?: string; to?: string }) {
    const dateWhere = this.buildDateWhere(params.from, params.to);
    const [sales, orders, purchases, returns, inventoryGroups, skus] =
      await Promise.all([
        this.dashboardRepository.findClosedSales(dateWhere),
        this.dashboardRepository.findOrders(dateWhere),
        this.dashboardRepository.findPurchases(dateWhere),
        this.dashboardRepository.findReturns(dateWhere),
        this.dashboardRepository.groupInventoryBySkuAndType(),
        this.dashboardRepository.findActiveSkus(),
      ]);

    const stockMap = this.buildStockMap(inventoryGroups);
    const tickets = sales.map((sale) => this.saleTotal(sale));
    const paidTotals = sales.map((sale) => this.paidTotal(sale));
    const paymentMethods = sales.flatMap((sale) =>
      sale.payments.map((payment) => payment.method),
    );
    const orderChannels = orders.map((order) => order.channel);
    const pendingOrderStatuses: OrderStatus[] = [
      OrderStatus.CONFIRMADO,
      OrderStatus.EMPACADO,
      OrderStatus.ENVIADO,
    ];
    const lowStockSkus = skus.filter(
      (sku) => (stockMap.get(sku.id) ?? 0) <= sku.minStock,
    );
    const purchaseLeadTimes = purchases
      .filter((purchase) => purchase.status === PurchaseStatus.RECIBIDA)
      .map((purchase) => hoursBetween(purchase.createdAt, purchase.receivedAt))
      .filter((value): value is number => value !== null);
    const deliveryLeadTimes = orders
      .map((order) => hoursBetween(order.confirmedAt, order.deliveredAt))
      .filter((value): value is number => value !== null);
    const salesWithReturns = sales.filter((sale) => sale.returns.length > 0)
      .length;
    const totalRevenue = round2(
      tickets.reduce((acc, value) => acc + value, 0),
    );
    const totalCollected = round2(
      paidTotals.reduce((acc, value) => acc + value, 0),
    );
    const webOrders = orders.filter((order) => order.channel === OrderChannel.WEB);

    return {
      range: {
        from: params.from ?? null,
        to: params.to ?? null,
      },
      kpis: {
        totalRevenue,
        totalCollected,
        pendingBalance: round2(totalRevenue - totalCollected),
        closedSales: sales.length,
        averageTicket: this.roundStat(mean(tickets)),
        medianTicket: this.roundStat(median(tickets)),
        ticketStdDev: this.roundStat(standardDeviation(tickets)),
        totalOrders: orders.length,
        webOrders: webOrders.length,
        pendingOrders: orders.filter((order) =>
          pendingOrderStatuses.includes(order.status),
        ).length,
        pendingWebOrders: webOrders.filter((order) =>
          pendingOrderStatuses.includes(order.status),
        ).length,
        pendingPurchases: purchases.filter(
          (purchase) => purchase.status === PurchaseStatus.REGISTRADA,
        ).length,
        lowStockSkus: lowStockSkus.length,
        returnDocuments: returns.length,
        returnRatePct:
          sales.length === 0 ? 0 : round2((salesWithReturns / sales.length) * 100),
      },
      modes: {
        paymentMethod: modeSummary(paymentMethods as PaymentMethod[]),
        orderChannel: modeSummary(orderChannels),
      },
      leadTimes: {
        purchaseReceptionHours: {
          average: this.roundStat(mean(purchaseLeadTimes)),
          median: this.roundStat(median(purchaseLeadTimes)),
        },
        deliveryHours: {
          average: this.roundStat(mean(deliveryLeadTimes)),
          median: this.roundStat(median(deliveryLeadTimes)),
        },
      },
    };
  }

  async salesSeries(params: { from?: string; to?: string }) {
    const dateWhere = this.buildDateWhere(params.from, params.to);
    const sales = await this.dashboardRepository.findClosedSales(dateWhere);

    const tickets = sales.map((sale) => this.saleTotal(sale));
    const paymentMethods = sales.flatMap((sale) =>
      sale.payments.map((payment) => payment.method),
    );
    const channels = sales.map((sale) => this.saleChannel(sale));
    const byDay = new Map<
      string,
      {
        day: string;
        closedSales: number;
        totalRevenue: number;
        averageTicket: number;
      }
    >();

    for (const sale of sales) {
      const day = dayKeyUTC(sale.closedAt ?? sale.createdAt);
      const ticket = this.saleTotal(sale);

      const current = byDay.get(day) ?? {
        day,
        closedSales: 0,
        totalRevenue: 0,
        averageTicket: 0,
      };

      current.closedSales += 1;
      current.totalRevenue = round2(current.totalRevenue + ticket);
      current.averageTicket = round2(current.totalRevenue / current.closedSales);

      byDay.set(day, current);
    }

    return {
      range: {
        from: params.from ?? null,
        to: params.to ?? null,
      },
      summary: {
        closedSales: sales.length,
        totalRevenue: round2(tickets.reduce((acc, value) => acc + value, 0)),
        averageTicket: this.roundStat(mean(tickets)),
        medianTicket: this.roundStat(median(tickets)),
        ticketStdDev: this.roundStat(standardDeviation(tickets)),
        paymentMethodMode: modeSummary(paymentMethods as PaymentMethod[]),
      },
      distributions: {
        channels: toFrequencyItems(channels),
        paymentMethods: toFrequencyItems(paymentMethods as PaymentMethod[]),
      },
      series: Array.from(byDay.values()).sort((a, b) => a.day.localeCompare(b.day)),
    };
  }

  async inventoryOverview(params: {
    from?: string;
    to?: string;
    daysWithoutMovement?: number;
  }) {
    const dateWhere = this.buildDateWhere(params.from, params.to);
    const thresholdDays = Number.isFinite(params.daysWithoutMovement as number)
      ? Math.max(1, Number(params.daysWithoutMovement))
      : 30;

    const [inventoryGroups, skus, lastMovementBySku, adjustmentReasons] =
      await Promise.all([
        this.dashboardRepository.groupInventoryBySkuAndType(),
        this.dashboardRepository.findActiveSkus(),
        this.dashboardRepository.findLastMovementBySku(),
        this.dashboardRepository.groupAdjustmentReasons(dateWhere),
      ]);

    const stockMap = this.buildStockMap(inventoryGroups);
    const lastMovementMap = new Map<number, Date | null>(
      lastMovementBySku.map((row) => [row.skuId, row._max.createdAt ?? null]),
    );
    const now = new Date();

    const items = skus.map((sku) => {
      const currentStock = stockMap.get(sku.id) ?? 0;
      const lastMovementAt = lastMovementMap.get(sku.id) ?? null;
      const inactivityBaseDate = lastMovementAt ?? sku.createdAt;
      const daysWithoutMovement = round2(
        daysBetween(inactivityBaseDate, now) ?? 0,
      );

      return {
        skuId: sku.id,
        skuCode: sku.skuCode,
        productId: sku.productId,
        productName: sku.product.name,
        categoryId: sku.product.categoryId,
        categoryName: sku.product.category.name,
        currentStock,
        minStock: sku.minStock,
        belowMinStock: currentStock <= sku.minStock,
        lastMovementAt,
        daysWithoutMovement,
      };
    });

    const lowStockItems = items.filter((item) => item.belowMinStock);
    const stagnantItems = items
      .filter((item) => item.daysWithoutMovement >= thresholdDays)
      .sort((left, right) => right.daysWithoutMovement - left.daysWithoutMovement);
    const inactiveDays = items.map((item) => item.daysWithoutMovement);
    const lowStockCategories = toFrequencyItems(
      lowStockItems.map((item) => item.categoryName),
    ).map((item) => ({
      categoryName: item.value,
      count: item.count,
      percentage: item.percentage,
    }));

    return {
      range: {
        from: params.from ?? null,
        to: params.to ?? null,
      },
      stock: {
        activeSkus: items.length,
        lowStockSkus: lowStockItems.length,
        lowStockCategories,
        lowStockItems: lowStockItems.slice(0, 10),
      },
      inactivity: {
        thresholdDays,
        averageDaysWithoutMovement: this.roundStat(mean(inactiveDays)),
        medianDaysWithoutMovement: this.roundStat(median(inactiveDays)),
        stdDevDaysWithoutMovement: this.roundStat(
          standardDeviation(inactiveDays),
        ),
        stagnantSkus: stagnantItems.slice(0, 10),
      },
      adjustments: adjustmentReasons
        .map((item) => ({
          reasonCode: item.reasonCode ?? 'SIN_CODIGO',
          count: item._count.id,
          percentage:
            adjustmentReasons.length === 0
              ? 0
              : round2(
                  (item._count.id /
                    adjustmentReasons.reduce(
                      (acc, current) => acc + current._count.id,
                      0,
                    )) *
                    100,
                ),
        }))
        .sort((a, b) => b.count - a.count),
    };
  }

  async ordersFunnel(params: { from?: string; to?: string }) {
    const dateWhere = this.buildDateWhere(params.from, params.to);
    const orders = await this.dashboardRepository.findOrders(dateWhere);

    const deliveredLeadTimes = orders
      .map((order) => hoursBetween(order.confirmedAt, order.deliveredAt))
      .filter((value): value is number => value !== null);

    const statusDistribution = toFrequencyItems(
      orders.map((order) => order.status),
    );
    const channelDistribution = toFrequencyItems(
      orders.map((order) => order.channel),
    );
    const shippingMix = toFrequencyItems(
      orders
        .map((order) => order.shipping?.type)
        .filter((value): value is ShippingType => value !== null && value !== undefined),
    );
    const matrix = Object.values(OrderChannel).map((channel) => ({
      channel,
      statuses: Object.fromEntries(
        Object.values(OrderStatus).map((status) => [
          status,
          orders.filter(
            (order) => order.channel === channel && order.status === status,
          ).length,
        ]),
      ),
    }));
    const ordersWithSale = orders.filter((order) => order.sale !== null).length;

    return {
      range: {
        from: params.from ?? null,
        to: params.to ?? null,
      },
      totalOrders: orders.length,
      statusDistribution,
      channelDistribution,
      channelStatusMatrix: matrix,
      shippingMix,
      conversion: {
        ordersWithSale,
        conversionRatePct:
          orders.length === 0 ? 0 : round2((ordersWithSale / orders.length) * 100),
      },
      deliveryLeadTimesHours: {
        sampleSize: deliveredLeadTimes.length,
        average: this.roundStat(mean(deliveredLeadTimes)),
        median: this.roundStat(median(deliveredLeadTimes)),
        stdDev: this.roundStat(standardDeviation(deliveredLeadTimes)),
      },
    };
  }

  async customersOverview(params: { from?: string; to?: string; limit?: number }) {
    const dateWhere = this.buildDateWhere(params.from, params.to);
    const limit = Number.isFinite(params.limit as number)
      ? Math.min(20, Math.max(1, Number(params.limit)))
      : 10;
    const sales = await this.dashboardRepository.findClosedSales(dateWhere);

    const grouped = new Map<
      number,
      {
        customerId: number;
        fullName: string;
        totalSales: number;
        moneySpent: number;
      }
    >();

    for (const sale of sales) {
      if (!sale.customerId || !sale.customer) continue;

      const ticket = this.saleTotal(sale);
      const current = grouped.get(sale.customerId) ?? {
        customerId: sale.customerId,
        fullName: sale.customer.fullName,
        totalSales: 0,
        moneySpent: 0,
      };

      current.totalSales += 1;
      current.moneySpent = round2(current.moneySpent + ticket);

      grouped.set(sale.customerId, current);
    }

    const customers = Array.from(grouped.values()).sort(
      (left, right) => right.moneySpent - left.moneySpent,
    );
    const spending = customers.map((customer) => customer.moneySpent);

    return {
      range: {
        from: params.from ?? null,
        to: params.to ?? null,
      },
      summary: {
        customersWithSales: customers.length,
        repeatCustomers: customers.filter((customer) => customer.totalSales >= 2)
          .length,
        averageSpend: this.roundStat(mean(spending)),
        medianSpend: this.roundStat(median(spending)),
        spendStdDev: this.roundStat(standardDeviation(spending)),
      },
      topCustomers: customers.slice(0, limit).map((customer) => ({
        ...customer,
        averageTicket: round2(customer.moneySpent / customer.totalSales),
      })),
    };
  }

  async alerts(params?: {
    pendingOrderHours?: number;
    pendingPurchaseDays?: number;
    lowStockMargin?: number;
  }) {
    const pendingOrderHours = Number.isFinite(params?.pendingOrderHours as number)
      ? Math.max(1, Number(params?.pendingOrderHours))
      : 24;
    const pendingPurchaseDays = Number.isFinite(
      params?.pendingPurchaseDays as number,
    )
      ? Math.max(1, Number(params?.pendingPurchaseDays))
      : 3;
    const lowStockMargin = Number.isFinite(params?.lowStockMargin as number)
      ? Math.max(0, Number(params?.lowStockMargin))
      : 0;

    const [orders, purchases, inventoryGroups, skus, lastMovementBySku] =
      await Promise.all([
        this.dashboardRepository.findOrders(),
        this.dashboardRepository.findPurchases(),
        this.dashboardRepository.groupInventoryBySkuAndType(),
        this.dashboardRepository.findActiveSkus(),
        this.dashboardRepository.findLastMovementBySku(),
      ]);

    const now = new Date();
    const pendingAlertStatuses: OrderStatus[] = [
      OrderStatus.CONFIRMADO,
      OrderStatus.EMPACADO,
      OrderStatus.ENVIADO,
    ];
    const stockMap = this.buildStockMap(inventoryGroups);
    const lastMovementMap = new Map<number, Date | null>(
      lastMovementBySku.map((row) => [row.skuId, row._max.createdAt ?? null]),
    );
    const items: Array<{
      type: 'LOW_STOCK' | 'ORDER_STALLED' | 'PURCHASE_PENDING';
      severity: 'critical' | 'warning' | 'info';
      entityType: 'sku' | 'order' | 'purchase';
      entityId: number;
      title: string;
      summary: string;
      occurredAt: Date;
      metrics: Record<string, number | string | null>;
    }> = [];

    for (const sku of skus) {
      const currentStock = stockMap.get(sku.id) ?? 0;
      const effectiveThreshold = sku.minStock + lowStockMargin;

      if (currentStock > effectiveThreshold) {
        continue;
      }

      const occurredAt = lastMovementMap.get(sku.id) ?? sku.createdAt;
      const severity =
        currentStock < sku.minStock ? 'critical' : currentStock === sku.minStock ? 'warning' : 'info';

      items.push({
        type: 'LOW_STOCK',
        severity,
        entityType: 'sku',
        entityId: sku.id,
        title: `SKU ${sku.skuCode} en umbral operativo`,
        summary: `${sku.product.name} tiene stock ${currentStock} con minimo ${sku.minStock}.`,
        occurredAt,
        metrics: {
          currentStock,
          minStock: sku.minStock,
          margin: lowStockMargin,
          category: sku.product.category.name,
        },
      });
    }

    for (const order of orders) {
      if (!pendingAlertStatuses.includes(order.status)) {
        continue;
      }

      const baseDate = order.confirmedAt ?? order.createdAt;
      const openHours = hoursBetween(baseDate, now);
      if (openHours === null || openHours < pendingOrderHours) {
        continue;
      }

      items.push({
        type: 'ORDER_STALLED',
        severity: openHours >= pendingOrderHours * 2 ? 'critical' : 'warning',
        entityType: 'order',
        entityId: order.id,
        title: `Pedido #${order.id} en estado ${order.status}`,
        summary: `Pedido ${order.channel}${order.publicCode ? ` ${order.publicCode}` : ` #${order.id}`} con ${round2(openHours)} horas sin cierre de ciclo.`,
        occurredAt: baseDate,
        metrics: {
          openHours: round2(openHours),
          thresholdHours: pendingOrderHours,
          status: order.status,
          channel: order.channel,
          publicCode: order.publicCode ?? null,
        },
      });
    }

    for (const purchase of purchases) {
      if (purchase.status !== PurchaseStatus.REGISTRADA) {
        continue;
      }

      const ageDays = daysBetween(purchase.createdAt, now);
      if (ageDays === null || ageDays < pendingPurchaseDays) {
        continue;
      }

      items.push({
        type: 'PURCHASE_PENDING',
        severity:
          ageDays >= pendingPurchaseDays * 2 ? 'critical' : 'warning',
        entityType: 'purchase',
        entityId: purchase.id,
        title: `Compra #${purchase.id} pendiente de recepcion`,
        summary: `Compra con proveedor ${purchase.supplier.name} sigue en REGISTRADA.`,
        occurredAt: purchase.createdAt,
        metrics: {
          ageDays: round2(ageDays),
          thresholdDays: pendingPurchaseDays,
          supplier: purchase.supplier.name,
        },
      });
    }

    const severityWeight = {
      critical: 3,
      warning: 2,
      info: 1,
    } as const;

    const sorted = items.sort((left, right) => {
      const severityDiff =
        severityWeight[right.severity] - severityWeight[left.severity];
      if (severityDiff !== 0) {
        return severityDiff;
      }

      return right.occurredAt.getTime() - left.occurredAt.getTime();
    });

    return {
      thresholds: {
        pendingOrderHours,
        pendingPurchaseDays,
        lowStockMargin,
      },
      totals: {
        total: sorted.length,
        critical: sorted.filter((item) => item.severity === 'critical').length,
        warning: sorted.filter((item) => item.severity === 'warning').length,
        info: sorted.filter((item) => item.severity === 'info').length,
      },
      items: sorted,
    };
  }
}
