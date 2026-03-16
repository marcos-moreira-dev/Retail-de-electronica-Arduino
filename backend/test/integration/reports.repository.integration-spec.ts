import { OrderChannel, OrderStatus, PrismaClient } from '@prisma/client';

import { PrismaService } from '../../src/prisma/prisma.service';
import { ReportsRepository } from '../../src/modules/reports/infrastructure/reports.repository';
import {
  createIntegrationPrismaClient,
  describeIfIntegrationDb,
  resetIntegrationDatabase,
  seedReportsIntegrationFixtures,
} from './helpers/integration-db';

describeIfIntegrationDb('ReportsRepository integration', () => {
  let prisma: PrismaClient;
  let repository: ReportsRepository;

  beforeAll(async () => {
    prisma = createIntegrationPrismaClient();
    repository = new ReportsRepository(prisma as unknown as PrismaService);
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

  it('loads closed sales summary with nested customer, sku, product, payments and author', async () => {
    const rows = await repository.findClosedSalesSummary({
      gte: new Date('2026-03-01T00:00:00.000Z'),
      lte: new Date('2026-03-31T23:59:59.999Z'),
    });

    expect(rows).toHaveLength(2);
    expect(rows[0].status).toBe('CERRADA');
    expect(rows[0].customer?.fullName).toBe('Cliente Integracion');
    expect(rows[0].createdBy.username).toBeDefined();
    expect(rows[0].items[0].sku.product.name).toBeDefined();
    expect(rows[0].payments.length).toBeGreaterThan(0);
  });

  it('aggregates inventory movements grouped by sku and type', async () => {
    const groups = await repository.groupInventoryBySkuAndType();

    expect(
      groups.some(
        (entry) => entry.type === 'ENTRADA' && entry._sum.quantity === 5,
      ),
    ).toBe(true);
    expect(
      groups.some(
        (entry) => entry.type === 'SALIDA' && entry._sum.quantity === 4,
      ),
    ).toBe(true);
  });

  it('returns pending whatsapp orders with items, product projection and shipping detail', async () => {
    const rows = await repository.findPendingOrders(OrderChannel.WHATSAPP, [
      OrderStatus.CONFIRMADO,
      OrderStatus.EMPACADO,
      OrderStatus.ENVIADO,
    ]);

    expect(rows).toHaveLength(2);
    expect(rows[0].channel).toBe(OrderChannel.WHATSAPP);
    expect(rows[0].items[0].sku.product.name).toBeDefined();
    expect(
      rows.some((row) => row.shipping?.address === 'Av. Siempre Viva 123'),
    ).toBe(true);
    expect(rows.every((row) => row.channel === OrderChannel.WHATSAPP)).toBe(
      true,
    );
  });
});
