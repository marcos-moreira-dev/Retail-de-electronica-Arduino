import { PrismaClient } from '@prisma/client';

import { seedCatalog } from './seeds/catalog.seed';
import { seedCore } from './seeds/core.seed';
import { seedMasters } from './seeds/masters.seed';
import { seedOperations } from './seeds/operations.seed';
import { DEV_PASSWORD, resetDatabase } from './seeds/shared.seed';

const prisma = new PrismaClient();

async function main() {
  await resetDatabase(prisma);

  const core = await seedCore(prisma);
  const catalog = await seedCatalog(prisma);
  const masters = await seedMasters(prisma);
  const operations = await seedOperations(prisma, {
    usersByRole: core.usersByRole,
    customers: masters.customers,
    suppliers: masters.suppliers,
    skus: catalog.skus,
    featuredSkus: catalog.featuredSkus,
    carts: masters.carts,
    addressesByCustomerId: masters.addressesByCustomerId,
  });

  console.log('Seed demo OK');
  console.table({
    roles: Object.keys(core.roleByName).length,
    users: core.users.length,
    categories: catalog.categories.length,
    products: catalog.products.length,
    skus: catalog.skus.length,
    suppliers: masters.suppliers.length,
    customers: masters.customers.length,
    customerAddresses: masters.customerAddresses.length,
    customerAccounts: masters.accounts.length,
    carts: masters.carts.length,
    cartItems: operations.cartItems.length,
    purchases: operations.purchases.length,
    orders: operations.orders.length,
    sales: operations.sales.length,
    returns: operations.returns.length,
  });
  console.log(`Usuario demo admin: admin / ${DEV_PASSWORD}`);
  console.log(
    'Nota: este seed es destructivo para desarrollo y repuebla la base completa.',
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
