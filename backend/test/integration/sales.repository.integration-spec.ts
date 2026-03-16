import { PrismaClient, SaleStatus } from '@prisma/client';

import { PrismaService } from '../../src/prisma/prisma.service';
import { SalesRepository } from '../../src/modules/sales/infrastructure/sales.repository';
import {
  createIntegrationPrismaClient,
  describeIfIntegrationDb,
  resetIntegrationDatabase,
  seedReportsIntegrationFixtures,
} from './helpers/integration-db';

describeIfIntegrationDb('SalesRepository integration', () => {
  let prisma: PrismaClient;
  let repository: SalesRepository;

  beforeAll(async () => {
    prisma = createIntegrationPrismaClient();
    repository = new SalesRepository(prisma as unknown as PrismaService);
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

  it('closes a sale and creates inventory output movements atomically', async () => {
    const customer = await prisma.customer.findFirstOrThrow();
    const seller = await prisma.user.findFirstOrThrow({
      where: { username: 'seller.integration' },
    });
    const sku = await prisma.sku.findFirstOrThrow({
      where: { skuCode: 'SENSOR-HC-SR04' },
    });

    const sale = await repository.createSale({
      customerId: customer.id,
      orderId: null,
      createdById: seller.id,
      requestKey: null,
      notes: 'Venta abierta integracion',
      items: [
        {
          skuId: sku.id,
          quantity: 2,
          unitPrice: 4.8,
          discount: 0,
        },
      ],
    });

    const closed = await repository.closeSaleWithInventoryProtection(sale.id, {
      notes: 'Venta cerrada integracion',
      createdById: seller.id,
      reason: 'Cierre administrativo',
      expectedStatus: SaleStatus.ABIERTA,
    });

    const movements = await prisma.inventoryMovement.findMany({
      where: { saleId: sale.id },
    });

    expect(closed.status).toBe(SaleStatus.CERRADA);
    expect(closed.closedAt).not.toBeNull();
    expect(closed.movements).toHaveLength(1);
    expect(movements[0]).toMatchObject({
      skuId: sku.id,
      quantity: 2,
      type: 'SALIDA',
      saleId: sale.id,
      createdById: seller.id,
      reasonCode: 'CIERRE_VENTA',
    });
  });

  it('creates payments linked to a sale and keeps detail include stable', async () => {
    const sale = await prisma.sale.findFirstOrThrow({
      where: { status: SaleStatus.CERRADA },
    });

    await repository.createPayment(sale.id, {
      requestKey: null,
      method: 'TARJETA',
      amount: 1.5,
      reference: 'POS-123',
    });

    const updated = await repository.findSaleById(sale.id);

    expect(updated).not.toBeNull();
    expect(updated!.payments.some((payment) => payment.reference === 'POS-123')).toBe(
      true,
    );
    expect(updated!.items[0].sku.product.category.name).toBeDefined();
  });

  it('returns the same sale when the create request is retried with the same key', async () => {
    const customer = await prisma.customer.findFirstOrThrow();
    const seller = await prisma.user.findFirstOrThrow({
      where: { username: 'seller.integration' },
    });
    const sku = await prisma.sku.findFirstOrThrow({
      where: { skuCode: 'SENSOR-HC-SR04' },
    });

    const payload = {
      customerId: customer.id,
      orderId: null,
      createdById: seller.id,
      requestKey: 'sale-int-repeat-001',
      notes: 'Venta idempotente',
      items: [
        {
          skuId: sku.id,
          quantity: 1,
          unitPrice: 4.8,
          discount: 0,
        },
      ],
    };

    const firstSale = await repository.createSale(payload);
    const repeatedSale = await repository.findSaleByRequestKey(seller.id, 'sale-int-repeat-001');

    expect(repeatedSale?.id).toBe(firstSale.id);
  });

  it('returns the same payment when the same payment key is retried', async () => {
    const sale = await prisma.sale.findFirstOrThrow({
      where: { status: SaleStatus.CERRADA },
    });

    await repository.createPayment(sale.id, {
      requestKey: 'payment-int-repeat-001',
      method: 'TRANSFERENCIA',
      amount: 2.25,
      reference: 'TRX-001',
    });

    const repeatedPayment = await repository.findPaymentByRequestKey(
      sale.id,
      'payment-int-repeat-001',
    );

    expect(repeatedPayment).not.toBeNull();
    expect(repeatedPayment?.reference).toBe('TRX-001');
  });
});
