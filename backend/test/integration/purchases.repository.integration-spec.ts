import { PrismaClient } from '@prisma/client';

import { PrismaService } from '../../src/prisma/prisma.service';
import { PurchasesRepository } from '../../src/modules/purchases/infrastructure/purchases.repository';
import {
  createIntegrationPrismaClient,
  describeIfIntegrationDb,
  resetIntegrationDatabase,
  seedReportsIntegrationFixtures,
} from './helpers/integration-db';

describeIfIntegrationDb('PurchasesRepository integration', () => {
  let prisma: PrismaClient;
  let repository: PurchasesRepository;

  beforeAll(async () => {
    prisma = createIntegrationPrismaClient();
    repository = new PurchasesRepository(prisma as unknown as PrismaService);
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

  it('receives a purchase and writes entry movements in the same transaction', async () => {
    const supplier = await prisma.supplier.findFirstOrThrow();
    const actor = await prisma.user.findFirstOrThrow({
      where: { username: 'admin.integration' },
    });
    const sku = await prisma.sku.findFirstOrThrow({
      where: { skuCode: 'SENSOR-HC-SR04' },
    });

    const purchase = await repository.createPurchase({
      supplierId: supplier.id,
      createdById: actor.id,
      requestKey: null,
      notes: 'Compra pendiente',
      items: [
        {
          skuId: sku.id,
          quantity: 3,
          unitCost: 3.75,
        },
      ],
    });

    const received = await repository.receivePurchase(purchase.id, {
      actorId: actor.id,
      currentNotes: purchase.notes,
      reason: 'Recepcion completa en bodega',
      items: purchase.items.map((item) => ({
        skuId: item.skuId,
        quantity: item.quantity,
      })),
    });

    const movements = await prisma.inventoryMovement.findMany({
      where: { purchaseId: purchase.id },
      orderBy: { id: 'asc' },
    });

    expect(received.status).toBe('RECIBIDA');
    expect(received.receivedAt).not.toBeNull();
    expect(received.items).toHaveLength(1);
    expect(received.notes).toContain('[RECIBIDA]');
    expect(movements).toHaveLength(1);
    expect(movements[0]).toMatchObject({
      skuId: sku.id,
      quantity: 3,
      createdById: actor.id,
      purchaseId: purchase.id,
      type: 'ENTRADA',
      reasonCode: 'RECEPCION_COMPRA',
    });
  });

  it('finds an already created purchase by the same idempotency key and actor', async () => {
    const supplier = await prisma.supplier.findFirstOrThrow();
    const actor = await prisma.user.findFirstOrThrow({
      where: { username: 'admin.integration' },
    });
    const sku = await prisma.sku.findFirstOrThrow({
      where: { skuCode: 'SENSOR-HC-SR04' },
    });

    const purchase = await repository.createPurchase({
      supplierId: supplier.id,
      createdById: actor.id,
      requestKey: 'purchase-int-repeat-001',
      notes: 'Compra idempotente',
      items: [
        {
          skuId: sku.id,
          quantity: 1,
          unitCost: 3.25,
        },
      ],
    });

    const repeated = await repository.findPurchaseByRequestKey(
      actor.id,
      'purchase-int-repeat-001',
    );

    expect(repeated?.id).toBe(purchase.id);
    expect(repeated?.items).toHaveLength(1);
  });
});
