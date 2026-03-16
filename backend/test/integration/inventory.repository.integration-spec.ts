import { InventoryReasonCode, PrismaClient } from '@prisma/client';

import { PrismaService } from '../../src/prisma/prisma.service';
import { InventoryRepository } from '../../src/modules/inventory/infrastructure/inventory.repository';
import {
  createIntegrationPrismaClient,
  describeIfIntegrationDb,
  resetIntegrationDatabase,
  seedReportsIntegrationFixtures,
} from './helpers/integration-db';

describeIfIntegrationDb('InventoryRepository integration', () => {
  let prisma: PrismaClient;
  let repository: InventoryRepository;

  beforeAll(async () => {
    prisma = createIntegrationPrismaClient();
    repository = new InventoryRepository(prisma as unknown as PrismaService);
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

  it('creates an adjustment and returns nested sku/product/category and actor', async () => {
    const sku = await prisma.sku.findFirstOrThrow({
      where: { skuCode: 'ARD-UNO-R3' },
    });
    const actor = await prisma.user.findFirstOrThrow({
      where: { username: 'admin.integration' },
    });

    const movement = await repository.createAdjustment({
      skuId: sku.id,
      quantity: -1,
      reason: 'Conteo de bodega',
      reasonCode: InventoryReasonCode.AJUSTE_MANUAL,
      createdById: actor.id,
    });

    expect(movement.reasonCode).toBe(InventoryReasonCode.AJUSTE_MANUAL);
    expect(movement.createdBy?.username).toBe('admin.integration');
    expect(movement.sku.product.category.name).toBeDefined();
  });

  it('lists movements with includes and groups stock by sku correctly', async () => {
    const skuLowStock = await prisma.sku.findFirstOrThrow({
      where: { skuCode: 'ARD-UNO-R3' },
    });
    const skuHealthy = await prisma.sku.findFirstOrThrow({
      where: { skuCode: 'SENSOR-HC-SR04' },
    });

    const movements = await repository.findMovements({}, 1, 20, {
      createdAt: 'desc',
    });
    const stockGroups = await repository.groupStockBySkuIds([
      skuLowStock.id,
      skuHealthy.id,
    ]);

    expect(movements.length).toBeGreaterThan(0);
    expect(movements[0].sku.product.category.name).toBeDefined();
    expect(
      stockGroups.some((group) => group.skuId === skuLowStock.id),
    ).toBe(true);
    expect(
      stockGroups.some((group) => group.skuId === skuHealthy.id),
    ).toBe(true);
  });
});
