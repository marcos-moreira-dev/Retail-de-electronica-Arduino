import { PrismaClient } from '@prisma/client';

import {
  createIntegrationPrismaClient,
  describeIfIntegrationDb,
  loadCanonicalSqlReport,
  resetIntegrationDatabase,
  seedReportsIntegrationFixtures,
} from './helpers/integration-db';

type SalesDailyRow = {
  day: Date;
  totalSales: bigint | number | string;
  itemsTotal: unknown;
  paidTotal: unknown;
};

type TopProductsRow = {
  skuCode: string;
  unitsSold: bigint | number | string;
  moneySold: unknown;
};

type LowStockRow = {
  skuCode: string;
  currentStock: bigint | number | string;
  minStock: number;
};

type PendingOrdersRow = {
  channel: string;
  status: string;
  customerFullName: string | null;
  shippingAddress: string | null;
};

function asNumber(value: bigint | number | string) {
  return Number(value);
}

jest.setTimeout(20000);

describeIfIntegrationDb('Canonical SQL reports integration', () => {
  let prisma: PrismaClient;

  beforeAll(async () => {
    prisma = createIntegrationPrismaClient();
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

  it('executes sales_daily.sql against the live schema', async () => {
    const sql = loadCanonicalSqlReport('sales_daily.sql');
    const rows = await prisma.$queryRawUnsafe<SalesDailyRow[]>(sql);

    expect(rows).toHaveLength(2);
    expect(asNumber(rows[0].totalSales)).toBeGreaterThanOrEqual(1);
  });

  it('executes top_products.sql and ranks seeded SKUs', async () => {
    const sql = loadCanonicalSqlReport('top_products.sql');
    const rows = await prisma.$queryRawUnsafe<TopProductsRow[]>(sql);

    expect(rows.length).toBeGreaterThan(0);
    expect(rows.some((row) => row.skuCode === 'ARD-UNO-R3')).toBe(true);
    expect(rows.some((row) => asNumber(row.unitsSold) >= 1)).toBe(true);
  });

  it('executes low_stock.sql and identifies operationally low SKUs', async () => {
    const sql = loadCanonicalSqlReport('low_stock.sql');
    const rows = await prisma.$queryRawUnsafe<LowStockRow[]>(sql);

    const lowStockRow = rows.find((row) => row.skuCode === 'ARD-UNO-R3');

    expect(lowStockRow).toBeDefined();
    expect(asNumber(lowStockRow!.currentStock)).toBeLessThanOrEqual(
      lowStockRow!.minStock,
    );
  });

  it('executes pending_orders.sql and only returns pending whatsapp orders', async () => {
    const sql = loadCanonicalSqlReport('pending_orders.sql');
    const rows = await prisma.$queryRawUnsafe<PendingOrdersRow[]>(sql);

    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.channel === 'WHATSAPP')).toBe(true);
    expect(rows.some((row) => row.shippingAddress === 'Av. Siempre Viva 123')).toBe(
      true,
    );
  });
});
