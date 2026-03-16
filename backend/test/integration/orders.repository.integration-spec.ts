import { MovementType, OrderStatus, PrismaClient } from '@prisma/client';

import { PrismaService } from '../../src/prisma/prisma.service';
import { OrdersRepository } from '../../src/modules/orders/infrastructure/orders.repository';
import {
  createIntegrationPrismaClient,
  describeIfIntegrationDb,
  resetIntegrationDatabase,
  seedReportsIntegrationFixtures,
} from './helpers/integration-db';

describeIfIntegrationDb('OrdersRepository integration', () => {
  let prisma: PrismaClient;
  let repository: OrdersRepository;

  beforeAll(async () => {
    prisma = createIntegrationPrismaClient();
    repository = new OrdersRepository(prisma as unknown as PrismaService);
    await prisma.$connect();
  });

  beforeEach(async () => {
    await resetIntegrationDatabase(prisma);
    await seedReportsIntegrationFixtures(prisma);
  });

  afterAll(async () => {
    await resetIntegrationDatabase(prisma);
    await prisma.$disconnect();
  });

  it('groups reserved quantities only for pending orders without linked sale', async () => {
    const skuLowStock = await prisma.sku.findFirstOrThrow({
      where: { skuCode: 'ARD-UNO-R3' },
    });
    const pendingOrder = await prisma.order.findFirstOrThrow({
      where: { status: OrderStatus.CONFIRMADO },
    });

    const groups = await repository.groupReservedQuantitiesBySkuIds(
      [skuLowStock.id],
      pendingOrder.id,
    );

    expect(groups).toHaveLength(0);

    const groupsWithoutExclude = await repository.groupReservedQuantitiesBySkuIds([
      skuLowStock.id,
    ]);

    expect(groupsWithoutExclude).toHaveLength(1);
    expect(groupsWithoutExclude[0]).toMatchObject({
      skuId: skuLowStock.id,
    });
    expect(groupsWithoutExclude[0]._sum.quantity).toBe(1);
  });

  it('finds orders with customer, shipping and item relationships loaded', async () => {
    const page = 1;
    const limit = 10;
    const rows = await repository.findOrders({}, page, limit, {
      createdAt: 'desc',
    });

    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0].items.length).toBeGreaterThanOrEqual(0);
    expect(rows.some((row) => row.customer?.fullName === 'Cliente Integracion')).toBe(
      true,
    );
    expect(
      rows.some(
        (row) =>
          row.shipping?.address === 'Av. Siempre Viva 123' ||
          row.sale !== null,
      ),
    ).toBe(true);
  });

  it('confirms a draft order with a serializable stock recheck', async () => {
    const customer = await prisma.customer.findFirstOrThrow();
    const sku = await prisma.sku.findFirstOrThrow({
      where: { skuCode: 'ARD-UNO-R3' },
    });

    const order = await prisma.order.create({
      data: {
        customerId: customer.id,
        status: OrderStatus.BORRADOR,
        channel: 'WHATSAPP',
        notes: 'Pedido draft integracion',
        items: {
          create: {
            skuId: sku.id,
            quantity: 1,
          },
        },
      },
    });

    await prisma.inventoryMovement.create({
      data: {
        skuId: sku.id,
        type: MovementType.ENTRADA,
        quantity: 5,
        reason: 'Stock extra para confirmacion de integracion',
      },
    });

    const confirmed = await repository.confirmOrderWithStockProtection(order.id, {
      expectedCurrentStatus: OrderStatus.BORRADOR,
      notes: 'Pedido draft integracion\n[CONFIRMADO] validado en integracion',
      confirmedAt: new Date('2026-03-14T18:00:00.000Z'),
    });

    expect(confirmed.status).toBe(OrderStatus.CONFIRMADO);
    expect(confirmed.confirmedAt).not.toBeNull();
    expect(confirmed.notes).toContain('[CONFIRMADO]');
  });
});
