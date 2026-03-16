import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  InventoryReasonCode,
  MovementType,
  OrderChannel,
  OrderStatus,
  PaymentMethod,
  PrismaClient,
  ReturnCondition,
  ReturnReasonCode,
  RoleName,
  SaleStatus,
  ShippingStatus,
  ShippingType,
} from '@prisma/client';
import bcrypt from 'bcrypt';

export const integrationDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;

export const describeIfIntegrationDb = integrationDatabaseUrl
  ? describe
  : describe.skip;

export function createIntegrationPrismaClient() {
  if (!integrationDatabaseUrl) {
    throw new Error(
      'TEST_DATABASE_URL o DATABASE_URL es requerido para pruebas de integracion.',
    );
  }

  return new PrismaClient({
    datasources: {
      db: {
        url: integrationDatabaseUrl,
      },
    },
  });
}

export async function resetIntegrationDatabase(prisma: PrismaClient) {
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE
      "audit_logs",
      "inventory_movements",
      "return_items",
      "returns",
      "payments",
      "sale_items",
      "sales",
      "shipping",
      "order_items",
      "orders",
      "shopping_cart_items",
      "shopping_carts",
      "customer_accounts",
      "customer_addresses",
      "purchase_items",
      "purchases",
      "skus",
      "products",
      "categories",
      "customers",
      "suppliers",
      "users",
      "roles"
    RESTART IDENTITY CASCADE;
  `);
}

export async function seedReportsIntegrationFixtures(prisma: PrismaClient) {
  const [adminRole, vendedorRole, bodegaRole] = await Promise.all([
    prisma.role.create({ data: { name: RoleName.ADMIN } }),
    prisma.role.create({ data: { name: RoleName.VENDEDOR } }),
    prisma.role.create({ data: { name: RoleName.BODEGA } }),
  ]);

  const [adminUser, sellerUser] = await Promise.all([
    prisma.user.create({
      data: {
        roleId: adminRole.id,
        name: 'Administrador Integracion',
        username: 'admin.integration',
        passwordHash: await bcrypt.hash('admin123', 10),
        active: true,
      },
    }),
    prisma.user.create({
      data: {
        roleId: vendedorRole.id,
        name: 'Vendedor Integracion',
        username: 'seller.integration',
        passwordHash: await bcrypt.hash('seller123', 10),
        active: true,
      },
    }),
  ]);

  const supplier = await prisma.supplier.create({
    data: {
      name: 'Proveedor Uno',
      email: 'proveedor@example.com',
      active: true,
    },
  });

  const customer = await prisma.customer.create({
    data: {
      fullName: 'Cliente Integracion',
      phone: '0999999999',
      email: 'cliente@example.com',
      active: true,
    },
  });

  const category = await prisma.category.create({
    data: {
      name: 'Controladores',
      description: 'Placas y controladores',
      active: true,
      published: true,
    },
  });

  const product = await prisma.product.create({
    data: {
      categoryId: category.id,
      name: 'Arduino Uno',
      description: 'Placa principal',
      active: true,
      published: true,
    },
  });

  const secondaryProduct = await prisma.product.create({
    data: {
      categoryId: category.id,
      name: 'Sensor Ultrasonico',
      description: 'Sensor de distancia',
      active: true,
      published: true,
    },
  });

  const [skuLowStock, skuHealthy] = await Promise.all([
    prisma.sku.create({
      data: {
        productId: product.id,
        skuCode: 'ARD-UNO-R3',
        referencePrice: '12.50',
        minStock: 3,
        active: true,
        published: true,
      },
    }),
    prisma.sku.create({
      data: {
        productId: secondaryProduct.id,
        skuCode: 'SENSOR-HC-SR04',
        referencePrice: '4.80',
        minStock: 1,
        active: true,
        published: true,
      },
    }),
  ]);

  const purchase = await prisma.purchase.create({
    data: {
      supplierId: supplier.id,
      createdById: adminUser.id,
      status: 'RECIBIDA',
      receivedAt: new Date('2026-03-02T10:00:00.000Z'),
      items: {
        create: [
          {
            skuId: skuLowStock.id,
            quantity: 5,
            unitCost: '8.00',
          },
        ],
      },
    },
  });

  await prisma.inventoryMovement.createMany({
    data: [
      {
        skuId: skuLowStock.id,
        type: MovementType.ENTRADA,
        quantity: 5,
        reasonCode: InventoryReasonCode.RECEPCION_COMPRA,
        createdById: adminUser.id,
        purchaseId: purchase.id,
        createdAt: new Date('2026-03-02T10:05:00.000Z'),
      },
      {
        skuId: skuLowStock.id,
        type: MovementType.SALIDA,
        quantity: 4,
        reasonCode: InventoryReasonCode.CIERRE_VENTA,
        createdById: sellerUser.id,
        createdAt: new Date('2026-03-04T14:10:00.000Z'),
      },
      {
        skuId: skuHealthy.id,
        type: MovementType.ENTRADA,
        quantity: 10,
        reasonCode: InventoryReasonCode.AJUSTE_MANUAL,
        createdById: adminUser.id,
        createdAt: new Date('2026-03-03T09:00:00.000Z'),
      },
    ],
  });

  const pendingWhatsappOrder = await prisma.order.create({
    data: {
      customerId: customer.id,
      channel: OrderChannel.WHATSAPP,
      status: OrderStatus.CONFIRMADO,
      notes: 'Pedido WhatsApp',
      confirmedAt: new Date('2026-03-05T12:00:00.000Z'),
      createdAt: new Date('2026-03-05T11:45:00.000Z'),
      items: {
        create: [
          {
            skuId: skuLowStock.id,
            quantity: 1,
            estimatedPrice: '12.50',
          },
        ],
      },
      shipping: {
        create: {
          type: ShippingType.ENVIO,
          status: ShippingStatus.PENDIENTE,
          address: 'Av. Siempre Viva 123',
          reference: 'Casa azul',
          contact: 'Cliente Integracion',
        },
      },
    },
    include: {
      shipping: true,
    },
  });

  const enRouteWhatsappOrder = await prisma.order.create({
    data: {
      customerId: customer.id,
      channel: OrderChannel.WHATSAPP,
      status: OrderStatus.ENVIADO,
      notes: 'Pedido en ruta',
      confirmedAt: new Date('2026-03-04T10:00:00.000Z'),
      shippedAt: new Date('2026-03-04T12:30:00.000Z'),
      createdAt: new Date('2026-03-04T09:30:00.000Z'),
      items: {
        create: [
          {
            skuId: skuHealthy.id,
            quantity: 2,
            estimatedPrice: '4.80',
          },
        ],
      },
    },
  });

  await prisma.order.create({
    data: {
      customerId: customer.id,
      channel: OrderChannel.MOSTRADOR,
      status: OrderStatus.CONFIRMADO,
      notes: 'Pedido mostrador',
      confirmedAt: new Date('2026-03-05T14:00:00.000Z'),
    },
  });

  const closedSaleA = await prisma.sale.create({
    data: {
      customerId: customer.id,
      createdById: sellerUser.id,
      status: SaleStatus.CERRADA,
      notes: 'Venta cerrada A',
      closedAt: new Date('2026-03-04T14:00:00.000Z'),
      items: {
        create: [
          {
            skuId: skuLowStock.id,
            quantity: 2,
            unitPrice: '12.50',
            discount: '1.00',
          },
        ],
      },
      payments: {
        create: [
          {
            method: PaymentMethod.TRANSFERENCIA,
            amount: '24.00',
            reference: 'TRX-001',
          },
        ],
      },
    },
    include: {
      items: true,
      payments: true,
    },
  });

  const closedSaleB = await prisma.sale.create({
    data: {
      customerId: customer.id,
      orderId: enRouteWhatsappOrder.id,
      createdById: adminUser.id,
      status: SaleStatus.CERRADA,
      notes: 'Venta cerrada B',
      closedAt: new Date('2026-03-03T16:30:00.000Z'),
      items: {
        create: [
          {
            skuId: skuHealthy.id,
            quantity: 1,
            unitPrice: '4.80',
            discount: '0.00',
          },
        ],
      },
      payments: {
        create: [
          {
            method: PaymentMethod.EFECTIVO,
            amount: '4.80',
          },
        ],
      },
    },
    include: {
      items: true,
      payments: true,
    },
  });

  await prisma.productReturn.create({
    data: {
      saleId: closedSaleB.id,
      createdById: adminUser.id,
      reasonCode: ReturnReasonCode.CAMBIO_DECISION,
      reason: 'Cliente cambio de decision',
      items: {
        create: [
          {
            skuId: skuHealthy.id,
            quantity: 1,
            condition: ReturnCondition.NUEVO,
          },
        ],
      },
    },
  });

  return {
    roles: { adminRole, vendedorRole, bodegaRole },
    users: { adminUser, sellerUser },
    supplier,
    customer,
    category,
    products: { product, secondaryProduct },
    skus: { skuLowStock, skuHealthy },
    purchase,
    orders: { pendingWhatsappOrder, enRouteWhatsappOrder },
    sales: { closedSaleA, closedSaleB },
  };
}

export function loadCanonicalSqlReport(fileName: string) {
  return readFileSync(
    resolve(__dirname, '../../../../db/sql/reports', fileName),
    'utf8',
  );
}
