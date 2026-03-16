import {
  Customer,
  CustomerAddress,
  InventoryReasonCode,
  MovementType,
  OrderChannel,
  OrderStatus,
  PaymentMethod,
  Prisma,
  PrismaClient,
  PurchaseStatus,
  ReturnCondition,
  ReturnReasonCode,
  RoleName,
  SaleStatus,
  ShippingStatus,
  ShippingType,
  ShoppingCart,
  Sku,
  Supplier,
  User,
} from '@prisma/client';

import {
  applyStock,
  atOffset,
  decimal,
  pickRing,
  priceFromReference,
  publicCode,
  roundMoney,
} from './shared.seed';

type SeededPurchase = Prisma.PurchaseGetPayload<{
  include: { items: true };
}>;

type SeededOrder = Prisma.OrderGetPayload<{
  include: { items: true; shipping: true };
}>;

type SeededSale = Prisma.SaleGetPayload<{
  include: { items: true; payments: true };
}>;

type SeededReturn = Prisma.ProductReturnGetPayload<{
  include: { items: true };
}>;

type SeedOperationsInput = {
  usersByRole: Record<RoleName, User[]>;
  customers: Customer[];
  suppliers: Supplier[];
  skus: Sku[];
  featuredSkus: Sku[];
  carts: ShoppingCart[];
  addressesByCustomerId: Map<number, CustomerAddress[]>;
};

function buildPurchaseStatuses(): PurchaseStatus[] {
  return [
    ...Array.from({ length: 20 }, () => PurchaseStatus.RECIBIDA),
    ...Array.from({ length: 7 }, () => PurchaseStatus.REGISTRADA),
    ...Array.from({ length: 3 }, () => PurchaseStatus.ANULADA),
  ];
}

function buildOrderStatuses(): OrderStatus[] {
  return [
    ...Array.from({ length: 5 }, () => OrderStatus.BORRADOR),
    ...Array.from({ length: 7 }, () => OrderStatus.CONFIRMADO),
    ...Array.from({ length: 5 }, () => OrderStatus.EMPACADO),
    ...Array.from({ length: 5 }, () => OrderStatus.ENVIADO),
    ...Array.from({ length: 5 }, () => OrderStatus.ENTREGADO),
    ...Array.from({ length: 3 }, () => OrderStatus.CANCELADO),
  ];
}

function orderShippingStatus(status: OrderStatus) {
  if (status === OrderStatus.ENTREGADO) {
    return ShippingStatus.ENTREGADO;
  }

  if (status === OrderStatus.ENVIADO) {
    return ShippingStatus.EN_RUTA;
  }

  return ShippingStatus.PENDIENTE;
}

function saleTotal(
  items: Array<{ quantity: number; unitPrice: number; discount: number }>,
) {
  return roundMoney(
    items.reduce(
      (acc, item) => acc + item.quantity * item.unitPrice - item.discount,
      0,
    ),
  );
}

function buildPaymentPlan(total: number, index: number, closed: boolean) {
  const methodRing = [
    PaymentMethod.TRANSFERENCIA,
    PaymentMethod.EFECTIVO,
    PaymentMethod.TARJETA,
  ] as const;

  if (!closed) {
    if (index % 3 === 0) {
      return [];
    }

    const partial = roundMoney(total * 0.4);
    return [
      {
        method: methodRing[index % methodRing.length],
        amount: partial,
        reference: `ABONO-${String(index + 1).padStart(4, '0')}`,
      },
    ];
  }

  if (index % 4 === 0) {
    const first = roundMoney(total * 0.55);
    return [
      {
        method: PaymentMethod.TRANSFERENCIA,
        amount: first,
        reference: `TRX-${String(index + 1).padStart(4, '0')}-A`,
      },
      {
        method: PaymentMethod.EFECTIVO,
        amount: roundMoney(total - first),
        reference: `TRX-${String(index + 1).padStart(4, '0')}-B`,
      },
    ];
  }

  return [
    {
      method: methodRing[index % methodRing.length],
      amount: total,
      reference: `PAGO-${String(index + 1).padStart(4, '0')}`,
    },
  ];
}

async function seedPurchases(
  prisma: PrismaClient,
  input: SeedOperationsInput,
  stockBySkuId: Map<number, number>,
) {
  const purchases: SeededPurchase[] = [];
  const activeSkus = input.skus.filter((sku) => sku.active);
  const creators = [
    ...input.usersByRole[RoleName.BODEGA],
    ...input.usersByRole[RoleName.ADMIN],
  ];

  for (const [index, status] of buildPurchaseStatuses().entries()) {
    const supplier = pickRing(input.suppliers, index);
    const createdBy = pickRing(creators, index);
    const createdAt = atOffset(75 - index * 2, 9 + (index % 5), index % 6);
    const receivedAt =
      status === PurchaseStatus.RECIBIDA
        ? atOffset(74 - index * 2, 13 + (index % 4), index % 5)
        : null;
    const itemSkus = [
      pickRing(activeSkus, index * 2),
      pickRing(activeSkus, index * 2 + 9),
    ].filter(
      (sku, itemIndex, array) =>
        array.findIndex((value) => value.id === sku.id) === itemIndex,
    );

    const items = itemSkus.map((sku, itemIndex) => ({
      skuId: sku.id,
      quantity: 12 + ((index + itemIndex * 3) % 14),
      unitCost: decimal(
        Math.max(
          1.8,
          roundMoney(priceFromReference(sku.referencePrice, 8.5) * 0.62),
        ),
      ),
    }));

    const purchase = await prisma.purchase.create({
      data: {
        supplierId: supplier.id,
        createdById: createdBy.id,
        status,
        notes: `Compra demo ${index + 1} para reposicion y pruebas de recepcion.`,
        receivedAt,
        createdAt,
        items: {
          create: items,
        },
      },
      include: {
        items: true,
      },
    });
    purchases.push(purchase);

    if (status !== PurchaseStatus.RECIBIDA || !receivedAt) {
      continue;
    }

    for (const [itemIndex, item] of purchase.items.entries()) {
      await prisma.inventoryMovement.create({
        data: {
          skuId: item.skuId,
          type: MovementType.ENTRADA,
          quantity: item.quantity,
          reasonCode: InventoryReasonCode.RECEPCION_COMPRA,
          reason: `Recepcion completa de compra demo ${index + 1}.`,
          createdById: createdBy.id,
          purchaseId: purchase.id,
          createdAt: new Date(
            receivedAt.getTime() + itemIndex * 30 * 60 * 1000,
          ),
        },
      });
      applyStock(stockBySkuId, item.skuId, MovementType.ENTRADA, item.quantity);
    }
  }

  return purchases;
}

async function seedOrders(prisma: PrismaClient, input: SeedOperationsInput) {
  const orders: SeededOrder[] = [];
  const orderStatuses = buildOrderStatuses();
  const activeSkus = input.skus.filter((sku) => sku.active);
  const webIndexes = new Set([5, 6, 7, 12, 13, 17, 18, 22, 23, 24, 25, 26]);
  let publicCodeCounter = 0;

  for (const [index, status] of orderStatuses.entries()) {
    const customer = pickRing(input.customers, index);
    const preferredAddress =
      input.addressesByCustomerId
        .get(customer.id)
        ?.find((address) => address.preferred) ??
      input.addressesByCustomerId.get(customer.id)?.[0];
    const channel = webIndexes.has(index)
      ? OrderChannel.WEB
      : index % 2 === 0
        ? OrderChannel.WHATSAPP
        : OrderChannel.MOSTRADOR;
    const shippingType =
      channel === OrderChannel.WEB || index % 3 !== 0
        ? ShippingType.ENVIO
        : ShippingType.RETIRO;
    const createdAt = atOffset(45 - index, 10 + (index % 6), index % 5);
    const confirmedAt =
      status === OrderStatus.BORRADOR
        ? null
        : new Date(createdAt.getTime() + 60 * 60 * 1000);
    const packedAt =
      status === OrderStatus.EMPACADO ||
      status === OrderStatus.ENVIADO ||
      status === OrderStatus.ENTREGADO
        ? new Date(createdAt.getTime() + 5 * 60 * 60 * 1000)
        : null;
    const shippedAt =
      status === OrderStatus.ENVIADO || status === OrderStatus.ENTREGADO
        ? new Date(createdAt.getTime() + 24 * 60 * 60 * 1000)
        : null;
    const deliveredAt =
      status === OrderStatus.ENTREGADO
        ? new Date(createdAt.getTime() + 3 * 24 * 60 * 60 * 1000)
        : null;
    const cancelledAt =
      status === OrderStatus.CANCELADO
        ? new Date(createdAt.getTime() + 4 * 60 * 60 * 1000)
        : null;
    const pool =
      channel === OrderChannel.WEB
        ? input.featuredSkus
        : index % 4 === 0
          ? input.featuredSkus
          : activeSkus;
    const pickedSkus = [
      pickRing(pool, index * 2),
      pickRing(pool, index * 2 + 5),
    ].filter(
      (sku, itemIndex, array) =>
        array.findIndex((value) => value.id === sku.id) === itemIndex,
    );

    const order = await prisma.order.create({
      data: {
        customerId: customer.id,
        publicCode: channel === OrderChannel.WEB ? publicCode(publicCodeCounter++) : null,
        channel,
        status,
        notes: `Pedido demo ${index + 1} canal ${channel.toLowerCase()}.`,
        checkoutPlacedAt:
          channel === OrderChannel.WEB
            ? new Date(createdAt.getTime() + 25 * 60 * 1000)
            : null,
        confirmedAt,
        packedAt,
        shippedAt,
        deliveredAt,
        cancelledAt,
        createdAt,
        items: {
          create: pickedSkus.map((sku, itemIndex) => ({
            skuId: sku.id,
            quantity: 1 + ((index + itemIndex) % 3),
            estimatedPrice: decimal(
              priceFromReference(sku.referencePrice, 9.5) + itemIndex * 1.25,
            ),
          })),
        },
        shipping: {
          create: {
            type: shippingType,
            status: orderShippingStatus(status),
            address:
              shippingType === ShippingType.ENVIO
                ? preferredAddress?.address ?? customer.address
                : null,
            reference:
              shippingType === ShippingType.ENVIO
                ? preferredAddress?.reference ?? 'Referencia demo'
                : null,
            contact: preferredAddress?.recipientName ?? customer.fullName,
            contactEmail: customer.email,
            estimatedDeliveryLabel:
              shippingType === ShippingType.RETIRO
                ? 'Retiro en 2 horas'
                : `Entrega estimada ${12 + (index % 24)}h`,
            estimatedMinHours:
              shippingType === ShippingType.RETIRO ? 2 : 12 + (index % 6),
            estimatedMaxHours:
              shippingType === ShippingType.RETIRO ? 6 : 24 + (index % 12),
          },
        },
      },
      include: {
        items: true,
        shipping: true,
      },
    });

    orders.push(order);
  }

  return orders;
}

async function seedSales(
  prisma: PrismaClient,
  input: SeedOperationsInput,
  orders: SeededOrder[],
  stockBySkuId: Map<number, number>,
) {
  const sales: SeededSale[] = [];
  const closedSales: SeededSale[] = [];
  const sellerPool = [
    ...input.usersByRole[RoleName.VENDEDOR],
    ...input.usersByRole[RoleName.ADMIN],
  ];
  const activeSkus = input.skus.filter((sku) => sku.active);
  const linkedOrders = orders.filter(
    (order) =>
      order.status === OrderStatus.ENVIADO ||
      order.status === OrderStatus.ENTREGADO,
  );

  for (const [index, order] of linkedOrders.entries()) {
    const createdBy = pickRing(sellerPool, index);
    const createdAt = new Date(
      (order.shippedAt ?? order.createdAt).getTime() + 45 * 60 * 1000,
    );
    const closedAt = new Date(createdAt.getTime() + 90 * 60 * 1000);
    const items = order.items.map((item, itemIndex) => ({
      skuId: item.skuId,
      quantity: item.quantity,
      unitPrice: priceFromReference(item.estimatedPrice, 11.5),
      discount: itemIndex === 0 && index % 3 === 0 ? 1.25 : 0,
    }));
    const total = saleTotal(items);
    const sale = await prisma.sale.create({
      data: {
        customerId: order.customerId,
        orderId: order.id,
        createdById: createdBy.id,
        status: SaleStatus.CERRADA,
        notes: `Venta cerrada derivada de pedido ${order.id}.`,
        closedAt,
        createdAt,
        items: {
          create: items.map((item) => ({
            skuId: item.skuId,
            quantity: item.quantity,
            unitPrice: decimal(item.unitPrice),
            discount: decimal(item.discount),
          })),
        },
        payments: {
          create: buildPaymentPlan(total, index, true).map((payment) => ({
            method: payment.method,
            amount: decimal(payment.amount),
            reference: payment.reference,
          })),
        },
      },
      include: {
        items: true,
        payments: true,
      },
    });
    sales.push(sale);
    closedSales.push(sale);

    for (const [itemIndex, item] of sale.items.entries()) {
      await prisma.inventoryMovement.create({
        data: {
          skuId: item.skuId,
          type: MovementType.SALIDA,
          quantity: item.quantity,
          reasonCode: InventoryReasonCode.CIERRE_VENTA,
          reason: `Salida por cierre de venta ligada al pedido ${order.id}.`,
          createdById: createdBy.id,
          saleId: sale.id,
          createdAt: new Date(closedAt.getTime() + itemIndex * 20 * 60 * 1000),
        },
      });
      applyStock(stockBySkuId, item.skuId, MovementType.SALIDA, item.quantity);
    }
  }

  for (let index = 0; index < 20; index += 1) {
    const createdBy = pickRing(sellerPool, index + linkedOrders.length);
    const customer = index % 5 === 0 ? null : pickRing(input.customers, index + 7);
    const createdAt = atOffset(34 - index, 11 + (index % 5), index % 6);
    const status = index < 12 ? SaleStatus.CERRADA : SaleStatus.ABIERTA;
    const closedAt =
      status === SaleStatus.CERRADA
        ? new Date(createdAt.getTime() + 2 * 60 * 60 * 1000)
        : null;
    const pickedSkus = [
      pickRing(activeSkus, index * 2 + 4),
      pickRing(activeSkus, index * 2 + 13),
    ].filter(
      (sku, itemIndex, array) =>
        array.findIndex((value) => value.id === sku.id) === itemIndex,
    );
    const items = pickedSkus.map((sku, itemIndex) => ({
      skuId: sku.id,
      quantity: 1 + ((index + itemIndex) % 3),
      unitPrice: priceFromReference(sku.referencePrice, 8.8) + itemIndex * 0.9,
      discount: itemIndex === 1 && index % 4 === 0 ? 0.75 : 0,
    }));
    const total = saleTotal(items);

    const sale = await prisma.sale.create({
      data: {
        customerId: customer?.id ?? null,
        createdById: createdBy.id,
        status,
        notes:
          status === SaleStatus.CERRADA
            ? `Venta directa cerrada demo ${index + 1}.`
            : `Venta directa abierta demo ${index + 1} con saldo pendiente.`,
        closedAt,
        createdAt,
        items: {
          create: items.map((item) => ({
            skuId: item.skuId,
            quantity: item.quantity,
            unitPrice: decimal(item.unitPrice),
            discount: decimal(item.discount),
          })),
        },
        payments: {
          create: buildPaymentPlan(
            total,
            index + linkedOrders.length,
            status === SaleStatus.CERRADA,
          ).map((payment) => ({
            method: payment.method,
            amount: decimal(payment.amount),
            reference: payment.reference,
          })),
        },
      },
      include: {
        items: true,
        payments: true,
      },
    });

    sales.push(sale);
    if (status === SaleStatus.CERRADA && closedAt) {
      closedSales.push(sale);

      for (const [itemIndex, item] of sale.items.entries()) {
        await prisma.inventoryMovement.create({
          data: {
            skuId: item.skuId,
            type: MovementType.SALIDA,
            quantity: item.quantity,
            reasonCode: InventoryReasonCode.CIERRE_VENTA,
            reason: `Salida por venta directa demo ${index + 1}.`,
            createdById: createdBy.id,
            saleId: sale.id,
            createdAt: new Date(
              closedAt.getTime() + itemIndex * 20 * 60 * 1000,
            ),
          },
        });
        applyStock(stockBySkuId, item.skuId, MovementType.SALIDA, item.quantity);
      }
    }
  }

  return { sales, closedSales };
}

async function seedReturns(
  prisma: PrismaClient,
  input: SeedOperationsInput,
  closedSales: SeededSale[],
  stockBySkuId: Map<number, number>,
) {
  const returns: SeededReturn[] = [];
  const creators = [
    ...input.usersByRole[RoleName.VENDEDOR],
    ...input.usersByRole[RoleName.ADMIN],
  ];
  const reasonCodes = [
    ReturnReasonCode.FALLA_TECNICA,
    ReturnReasonCode.ERROR_DESPACHO,
    ReturnReasonCode.INCOMPATIBILIDAD,
    ReturnReasonCode.CAMBIO_DECISION,
    ReturnReasonCode.OTRO,
  ] as const;
  const conditions = [
    ReturnCondition.NUEVO,
    ReturnCondition.USADO,
    ReturnCondition.DEFECTUOSO,
  ] as const;

  for (let index = 0; index < 30; index += 1) {
    const sale = pickRing(closedSales, index);
    const saleItem = pickRing(sale.items, index);
    const createdBy = pickRing(creators, index);
    const baseDate = new Date(sale.closedAt ?? sale.createdAt);
    const createdAt = new Date(
      baseDate.getTime() + (index % 9 + 1) * 24 * 60 * 60 * 1000,
    );
    const returnRecord = await prisma.productReturn.create({
      data: {
        saleId: sale.id,
        createdById: createdBy.id,
        reasonCode: reasonCodes[index % reasonCodes.length],
        reason: `Devolucion demo ${index + 1} para revisar compatibilidad o estado del item.`,
        createdAt,
        items: {
          create: {
            skuId: saleItem.skuId,
            quantity: 1,
            condition: conditions[index % conditions.length],
          },
        },
      },
      include: {
        items: true,
      },
    });
    returns.push(returnRecord);

    await prisma.inventoryMovement.create({
      data: {
        skuId: saleItem.skuId,
        type: MovementType.DEVOLUCION,
        quantity: 1,
        reasonCode: InventoryReasonCode.DEVOLUCION_CLIENTE,
        reason: `Ingreso por devolucion demo ${index + 1}.`,
        createdById: createdBy.id,
        saleId: sale.id,
        returnId: returnRecord.id,
        createdAt: new Date(createdAt.getTime() + 20 * 60 * 1000),
      },
    });
    applyStock(stockBySkuId, saleItem.skuId, MovementType.DEVOLUCION, 1);
  }

  return returns;
}

async function seedAdjustments(
  prisma: PrismaClient,
  input: SeedOperationsInput,
  stockBySkuId: Map<number, number>,
) {
  const createdBy = input.usersByRole[RoleName.BODEGA][0];
  const targetStocks = new Map<string, number>([
    ['KIT-UNO-LAB-STD', 42],
    ['KIT-SENSOR-CAMPUS-STD', 18],
    ['ESP32-MAKER-WROOM', 10],
    ['TOOL-SOLDER-IRON-60W', 4],
    ['KIT-BREADBOARD-JUMPER', 0],
    ['SENSOR-DHT-CAMPUS', 7],
    ['SENSOR-HCSR04-COMP', 3],
    ['DRIVER-L298N-COMP', 11],
    ['DISPLAY-LCD16X2-I2C', 2],
    ['LED-RGB-PACK-40', 24],
    ['ACT-SERVO-MICRO-COMP', 14],
    ['MOD-RELAY-2CH-COMP', 6],
  ]);

  for (const [skuCode, target] of targetStocks.entries()) {
    const sku = input.skus.find((item) => item.skuCode === skuCode);
    if (!sku) {
      continue;
    }

    const current = stockBySkuId.get(sku.id) ?? 0;
    const delta = target - current;
    if (delta === 0) {
      continue;
    }

    await prisma.inventoryMovement.create({
      data: {
        skuId: sku.id,
        type: MovementType.AJUSTE,
        quantity: delta,
        reasonCode: InventoryReasonCode.AJUSTE_MANUAL,
        reason: `Ajuste demo para dejar stock visible en ${target} unidades.`,
        createdById: createdBy.id,
        createdAt: atOffset(1, 8, 15),
      },
    });
    applyStock(stockBySkuId, sku.id, MovementType.AJUSTE, delta);
  }

  const extraAdjustmentCandidates = input.skus
    .filter((sku) => sku.active)
    .slice(12, 30);

  for (const [index, sku] of extraAdjustmentCandidates.entries()) {
    const delta = index % 2 === 0 ? 3 : -2;
    await prisma.inventoryMovement.create({
      data: {
        skuId: sku.id,
        type: MovementType.AJUSTE,
        quantity: delta,
        reasonCode: InventoryReasonCode.AJUSTE_MANUAL,
        reason: `Ajuste operativo demo ${index + 1}.`,
        createdById: createdBy.id,
        createdAt: atOffset(2 + (index % 4), 9 + (index % 5), index % 6),
      },
    });
    applyStock(stockBySkuId, sku.id, MovementType.AJUSTE, delta);
  }
}

async function seedCartItems(prisma: PrismaClient, input: SeedOperationsInput) {
  const cartItems: Array<{
    cartId: number;
    skuId: number;
    quantity: number;
    unitPriceSnapshot: string | null;
  }> = [];

  for (const [index, cart] of input.carts.entries()) {
    const skuA = pickRing(input.featuredSkus, index);
    const skuB = pickRing(input.featuredSkus, index + 4);
    const items = [skuA, skuB].filter(
      (sku, itemIndex, array) =>
        array.findIndex((candidate) => candidate.id === sku.id) === itemIndex,
    );

    items.forEach((sku, itemIndex) => {
      cartItems.push({
        cartId: cart.id,
        skuId: sku.id,
        quantity: 1 + ((index + itemIndex) % 2),
        unitPriceSnapshot:
          sku.referencePrice === null
            ? null
            : decimal(priceFromReference(sku.referencePrice, 9.5)),
      });
    });
  }

  await prisma.shoppingCartItem.createMany({
    data: cartItems,
  });

  return cartItems;
}

async function seedAuditLogs(
  prisma: PrismaClient,
  input: SeedOperationsInput,
  purchases: SeededPurchase[],
  orders: SeededOrder[],
  sales: SeededSale[],
  returns: SeededReturn[],
) {
  const users = [
    ...input.usersByRole[RoleName.ADMIN],
    ...input.usersByRole[RoleName.VENDEDOR],
    ...input.usersByRole[RoleName.BODEGA],
  ];
  const modules = [
    'AUTH',
    'CATALOG',
    'INVENTORY',
    'PURCHASES',
    'ORDERS',
    'SHIPPING',
    'SALES',
    'RETURNS',
    'REPORTS',
    'DASHBOARD',
    'STOREFRONT',
  ] as const;

  const data = Array.from({ length: 120 }, (_, index) => {
    const module = modules[index % modules.length];
    const user = users[index % users.length];
    const purchase = pickRing(purchases, index);
    const order = pickRing(orders, index);
    const sale = pickRing(sales, index);
    const returnRecord = pickRing(returns, index);

    const entityMap = {
      AUTH: { entityType: 'User', entityId: user.id },
      CATALOG: {
        entityType: 'Sku',
        entityId: input.skus[index % input.skus.length].id,
      },
      INVENTORY: {
        entityType: 'Sku',
        entityId: input.skus[(index + 5) % input.skus.length].id,
      },
      PURCHASES: { entityType: 'Purchase', entityId: purchase.id },
      ORDERS: { entityType: 'Order', entityId: order.id },
      SHIPPING: { entityType: 'Shipping', entityId: order.shipping?.id ?? null },
      SALES: { entityType: 'Sale', entityId: sale.id },
      RETURNS: { entityType: 'Return', entityId: returnRecord.id },
      REPORTS: { entityType: 'Report', entityId: null },
      DASHBOARD: { entityType: 'Dashboard', entityId: null },
      STOREFRONT: {
        entityType: 'ShoppingCart',
        entityId: input.carts[index % input.carts.length].id,
      },
    } as const;

    return {
      module,
      action:
        module === 'AUTH'
          ? 'LOGIN'
          : module === 'REPORTS' || module === 'DASHBOARD'
            ? 'VIEW'
            : 'SYNC',
      entityType: entityMap[module].entityType,
      entityId: entityMap[module].entityId,
      summary: `Evento demo ${index + 1} del modulo ${module.toLowerCase()}.`,
      requestId: `seed-req-${String(index + 1).padStart(4, '0')}`,
      metadata: {
        demo: true,
        sequence: index + 1,
        module,
      },
      userId: module === 'STOREFRONT' && index % 4 === 0 ? null : user.id,
      createdAt: atOffset(40 - (index % 30), 8 + (index % 10), index % 6),
    };
  });

  await prisma.auditLog.createMany({ data });
}

export async function seedOperations(
  prisma: PrismaClient,
  input: SeedOperationsInput,
) {
  const stockBySkuId = new Map<number, number>();
  const purchases = await seedPurchases(prisma, input, stockBySkuId);
  const orders = await seedOrders(prisma, input);
  const { sales, closedSales } = await seedSales(
    prisma,
    input,
    orders,
    stockBySkuId,
  );
  const returns = await seedReturns(
    prisma,
    input,
    closedSales,
    stockBySkuId,
  );

  await seedAdjustments(prisma, input, stockBySkuId);
  const cartItems = await seedCartItems(prisma, input);
  await seedAuditLogs(prisma, input, purchases, orders, sales, returns);

  return {
    purchases,
    orders,
    sales,
    returns,
    cartItems,
    stockBySkuId,
  };
}
