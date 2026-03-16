import { Injectable } from '@nestjs/common';
import {
  MovementType,
  OrderChannel,
  OrderStatus,
} from '@prisma/client';

import {
  buildDateRangeWhere,
  dayKeyUTC,
} from '../../shared/application/date-range.util';
import { round2 } from '../../shared/application/statistics.util';
import { ReportsRepository } from '../infrastructure/reports.repository';

function signedQuantity(type: MovementType, quantity: number) {
  switch (type) {
    case MovementType.ENTRADA:
      return +quantity;
    case MovementType.SALIDA:
      return -quantity;
    case MovementType.DEVOLUCION:
      return +quantity;
    case MovementType.AJUSTE:
      return quantity;
    default:
      return quantity;
  }
}

@Injectable()
/**
 * Expone reportes tabulares del dominio comercial sin delegar al frontend calculos sensibles como
 * dinero vendido, saldo cobrado o stock disponible. La idea didactica es clara: los frontends
 * consumen lecturas ya coherentes con el negocio en lugar de recomponerlas por su cuenta.
 */
export class ReportsService {
  constructor(private readonly reportsRepository: ReportsRepository) {}

  private buildDateWhere(from?: string, to?: string) {
    return buildDateRangeWhere({ from, to });
  }

  /**
   * Agrupa ventas cerradas por dia y conserva dos lecturas separadas: lo vendido por items y lo
   * efectivamente cobrado. Esa diferencia importa porque una venta puede existir con saldo
   * pendiente, y el reporte debe mostrarlo sin mezclar facturacion comercial con cobranza.
   */
  async salesDaily(params: { from?: string; to?: string }) {
    const closedAt = this.buildDateWhere(params.from, params.to);
    const sales = await this.reportsRepository.findClosedSalesForDaily(closedAt);

    const byDay = new Map<
      string,
      { day: string; totalSales: number; itemsTotal: number; paidTotal: number }
    >();

    for (const sale of sales) {
      const day = dayKeyUTC(sale.closedAt ?? sale.createdAt);

      let itemsTotal = 0;
      for (const item of sale.items) {
        itemsTotal +=
          item.quantity * Number(item.unitPrice) - Number(item.discount);
      }

      let paidTotal = 0;
      for (const payment of sale.payments) {
        paidTotal += Number(payment.amount);
      }

      const current = byDay.get(day) || {
        day,
        totalSales: 0,
        itemsTotal: 0,
        paidTotal: 0,
      };

      current.totalSales += 1;
      current.itemsTotal = round2(current.itemsTotal + itemsTotal);
      current.paidTotal = round2(current.paidTotal + paidTotal);

      byDay.set(day, current);
    }

    return {
      from: params.from || null,
      to: params.to || null,
      items: Array.from(byDay.values()).sort((a, b) =>
        a.day < b.day ? 1 : -1,
      ),
    };
  }

  async salesSummary(params: { from?: string; to?: string }) {
    const closedAt = this.buildDateWhere(params.from, params.to);
    const sales = await this.reportsRepository.findClosedSalesSummary(closedAt);

    return {
      from: params.from || null,
      to: params.to || null,
      items: sales.map((sale) => {
        const itemsTotal = round2(
          sale.items.reduce(
            (acc, item) =>
              acc +
              item.quantity * Number(item.unitPrice) -
              Number(item.discount),
            0,
          ),
        );

        const paidTotal = round2(
          sale.payments.reduce(
            (acc, payment) => acc + Number(payment.amount),
            0,
          ),
        );

        return {
          saleId: sale.id,
          createdAt: sale.createdAt,
          closedAt: sale.closedAt,
          status: sale.status,
          customer: sale.customer
            ? {
                id: sale.customer.id,
                fullName: sale.customer.fullName,
                phone: sale.customer.phone,
                email: sale.customer.email,
                cedulaRuc: sale.customer.cedulaRuc,
              }
            : null,
          createdBy: sale.createdBy,
          itemsTotal,
          paidTotal,
          balance: round2(itemsTotal - paidTotal),
          items: sale.items.map((item) => ({
            id: item.id,
            skuId: item.skuId,
            skuCode: item.sku?.skuCode,
            productName: item.sku?.product?.name,
            quantity: item.quantity,
            unitPrice: Number(item.unitPrice),
            discount: Number(item.discount),
            lineTotal: round2(
              item.quantity * Number(item.unitPrice) - Number(item.discount),
            ),
          })),
        };
      }),
    };
  }

  async topProducts(params: {
    from?: string;
    to?: string;
    limit?: number;
    mode?: 'units' | 'money';
  }) {
    const closedAt = this.buildDateWhere(params.from, params.to);
    const limit = Number.isFinite(params.limit as number)
      ? Math.min(50, Math.max(1, Number(params.limit)))
      : 10;
    const mode = params.mode === 'money' ? 'money' : 'units';

    const saleItems = await this.reportsRepository.findSaleItemsForTopProducts(
      closedAt,
    );

    const grouped = new Map<
      string,
      {
        productId: number;
        productName: string;
        skuId: number;
        skuCode: string;
        unitsSold: number;
        moneySold: number;
      }
    >();

    for (const item of saleItems) {
      const sku = item.sku;
      const product = sku?.product;
      if (!sku || !product) continue;

      const key = `${product.id}:${sku.id}`;
      const current = grouped.get(key) || {
        productId: product.id,
        productName: product.name,
        skuId: sku.id,
        skuCode: sku.skuCode,
        unitsSold: 0,
        moneySold: 0,
      };

      current.unitsSold += item.quantity;
      current.moneySold = round2(
        current.moneySold +
          item.quantity * Number(item.unitPrice) -
          Number(item.discount),
      );

      grouped.set(key, current);
    }

    const items = Array.from(grouped.values()).sort((a, b) => {
      if (mode === 'money') return b.moneySold - a.moneySold;
      return b.unitsSold - a.unitsSold;
    });

    return {
      from: params.from || null,
      to: params.to || null,
      mode,
      limit,
      items: items.slice(0, limit),
    };
  }

  async lowStock(params: { threshold?: number }) {
    const manualThreshold = Number.isFinite(params.threshold as number)
      ? Math.max(0, Number(params.threshold))
      : undefined;

    const grouped = await this.reportsRepository.groupInventoryBySkuAndType();
    const stockMap = new Map<number, number>();
    for (const group of grouped) {
      const quantity = group._sum.quantity ?? 0;
      const signed = signedQuantity(group.type, quantity);
      stockMap.set(group.skuId, (stockMap.get(group.skuId) ?? 0) + signed);
    }

    const skus = await this.reportsRepository.findActiveSkusForLowStock();
    const items = skus
      .map((sku) => {
        const currentStock = stockMap.get(sku.id) ?? 0;
        return {
          skuId: sku.id,
          skuCode: sku.skuCode,
          productId: sku.productId,
          productName: sku.product?.name,
          currentStock,
          minStock: sku.minStock,
          effectiveThreshold: manualThreshold ?? sku.minStock,
        };
      })
      .filter((item) => item.currentStock <= item.effectiveThreshold)
      .sort((a, b) => a.currentStock - b.currentStock);

    return {
      threshold: manualThreshold ?? null,
      mode: manualThreshold === undefined ? 'sku.minStock' : 'manual',
      items,
    };
  }

  async topCustomers(params: { from?: string; to?: string; limit?: number }) {
    const closedAt = this.buildDateWhere(params.from, params.to);
    const limit = Number.isFinite(params.limit as number)
      ? Math.min(50, Math.max(1, Number(params.limit)))
      : 10;

    const sales = await this.reportsRepository.findClosedSalesForTopCustomers(
      closedAt,
    );

    const grouped = new Map<
      number,
      {
        customerId: number;
        fullName: string;
        phone: string | null;
        totalSales: number;
        moneySpent: number;
      }
    >();

    for (const sale of sales) {
      if (!sale.customerId || !sale.customer) continue;

      const itemsTotal = sale.items.reduce(
        (acc, item) =>
          acc + item.quantity * Number(item.unitPrice) - Number(item.discount),
        0,
      );

      const current = grouped.get(sale.customerId) || {
        customerId: sale.customerId,
        fullName: sale.customer.fullName,
        phone: sale.customer.phone || null,
        totalSales: 0,
        moneySpent: 0,
      };

      current.totalSales += 1;
      current.moneySpent = round2(current.moneySpent + itemsTotal);

      grouped.set(sale.customerId, current);
    }

    return {
      from: params.from || null,
      to: params.to || null,
      limit,
      items: Array.from(grouped.values())
        .sort((a, b) => b.moneySpent - a.moneySpent)
        .slice(0, limit),
    };
  }

  async pendingOrders(params: { channel?: OrderChannel }) {
    const channel =
      params.channel && Object.values(OrderChannel).includes(params.channel)
        ? params.channel
        : OrderChannel.WHATSAPP;

    const pendingStatuses: OrderStatus[] = [
      OrderStatus.CONFIRMADO,
      OrderStatus.EMPACADO,
      OrderStatus.ENVIADO,
    ];

    const orders = await this.reportsRepository.findPendingOrders(
      channel,
      pendingStatuses,
    );

    return {
      channel,
      statuses: pendingStatuses,
      total: orders.length,
      items: orders.map((order) => ({
        orderId: order.id,
        publicCode: order.publicCode ?? null,
        channel: order.channel,
        status: order.status,
        createdAt: order.createdAt,
        checkoutPlacedAt: order.checkoutPlacedAt,
        updatedAt: order.updatedAt,
        confirmedAt: order.confirmedAt,
        packedAt: order.packedAt,
        shippedAt: order.shippedAt,
        deliveredAt: order.deliveredAt,
        cancelledAt: order.cancelledAt,
        customer: order.customer
          ? {
              id: order.customer.id,
              fullName: order.customer.fullName,
              phone: order.customer.phone,
              email: order.customer.email,
            }
          : null,
        notes: order.notes || null,
        itemsCount: order.items.length,
        items: order.items.map((item) => ({
          id: item.id,
          skuId: item.skuId,
          skuCode: item.sku?.skuCode,
          productName: item.sku?.product?.name,
          quantity: item.quantity,
          estimatedPrice:
            item.estimatedPrice !== null && item.estimatedPrice !== undefined
              ? Number(item.estimatedPrice)
              : null,
        })),
        shipping: order.shipping
          ? {
              id: order.shipping.id,
              type: order.shipping.type,
              status: order.shipping.status,
              address: order.shipping.address,
              reference: order.shipping.reference,
              contact: order.shipping.contact,
              contactEmail: order.shipping.contactEmail,
              estimatedDeliveryLabel: order.shipping.estimatedDeliveryLabel,
              estimatedMinHours: order.shipping.estimatedMinHours,
              estimatedMaxHours: order.shipping.estimatedMaxHours,
            }
          : null,
      })),
    };
  }
}
