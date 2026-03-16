import {
  CustomerAuthProvider,
  MovementType,
  OrderChannel,
  OrderStatus,
  PrismaClient,
  ShippingType,
} from '@prisma/client';

import { OrdersRepository } from '../../src/modules/orders/infrastructure/orders.repository';
import { StorefrontOrderRepository } from '../../src/modules/storefront/infrastructure/storefront-order.repository';
import { PrismaService } from '../../src/prisma/prisma.service';
import {
  createIntegrationPrismaClient,
  describeIfIntegrationDb,
  resetIntegrationDatabase,
  seedReportsIntegrationFixtures,
} from './helpers/integration-db';

describeIfIntegrationDb('StorefrontOrderRepository integration', () => {
  let prisma: PrismaClient;
  let storefrontRepository: StorefrontOrderRepository;
  let ordersRepository: OrdersRepository;

  beforeAll(async () => {
    prisma = createIntegrationPrismaClient();
    storefrontRepository = new StorefrontOrderRepository(
      prisma as unknown as PrismaService,
    );
    ordersRepository = new OrdersRepository(prisma as unknown as PrismaService);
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

  it('creates a persisted WEB order, snapshots ETA and clears the cart', async () => {
    const customer = await prisma.customer.findFirstOrThrow({
      where: { email: 'cliente@example.com' },
    });
    const sku = await prisma.sku.findFirstOrThrow({
      where: { skuCode: 'ARD-UNO-R3' },
    });
    const account = await prisma.customerAccount.create({
      data: {
        customerId: customer.id,
        provider: CustomerAuthProvider.GOOGLE,
        providerSubject: 'integration-google-subject',
        email: customer.email!,
        emailVerified: true,
        active: true,
      },
    });
    const cart = await prisma.shoppingCart.create({
      data: {
        customerAccountId: account.id,
      },
    });

    await prisma.shoppingCartItem.create({
      data: {
        cartId: cart.id,
        skuId: sku.id,
        quantity: 1,
        unitPriceSnapshot: '12.50',
      },
    });

    await prisma.inventoryMovement.create({
      data: {
        skuId: sku.id,
        type: MovementType.ENTRADA,
        quantity: 5,
        reason: 'Stock extra para checkout de integracion',
      },
    });

    const order = await storefrontRepository.createWebOrder({
      customerAccountId: account.id,
      customerId: customer.id,
      idempotencyKey: 'checkout-int-001',
      contactPhone: '0981111111',
      shippingType: ShippingType.ENVIO,
      address: 'Guayaquil, Alborada etapa 3',
      reference: 'Casa esquinera',
      notes: 'Entregar por la tarde',
      estimatedDelivery: {
        label: 'Entrega hipotetica dentro de 6 a 24 horas en Guayaquil.',
        minHours: 6,
        maxHours: 24,
      },
    });

    expect(order.channel).toBe(OrderChannel.WEB);
    expect(order.status).toBe(OrderStatus.CONFIRMADO);
    expect(order.publicCode).toMatch(/^WEB-\d{8}-\d{6}$/);
    expect(order.checkoutPlacedAt).not.toBeNull();
    expect(order.shipping).toMatchObject({
      type: ShippingType.ENVIO,
      contact: '0981111111',
      contactEmail: 'cliente@example.com',
      estimatedDeliveryLabel:
        'Entrega hipotetica dentro de 6 a 24 horas en Guayaquil.',
      estimatedMinHours: 6,
      estimatedMaxHours: 24,
    });

    const cartItemsAfterCheckout = await prisma.shoppingCartItem.count({
      where: {
        cartId: cart.id,
      },
    });
    expect(cartItemsAfterCheckout).toBe(0);

    const updatedCustomer = await prisma.customer.findUniqueOrThrow({
      where: { id: customer.id },
    });
    expect(updatedCustomer.phone).toBe('0981111111');
    expect(updatedCustomer.address).toBe('Guayaquil, Alborada etapa 3');

    const adminLookup = await ordersRepository.findOrderByPublicCode(
      order.publicCode!,
    );
    expect(adminLookup).toMatchObject({
      id: order.id,
      channel: OrderChannel.WEB,
      publicCode: order.publicCode,
    });

    const adminList = await ordersRepository.findOrders(
      { channel: OrderChannel.WEB },
      1,
      10,
      { checkoutPlacedAt: 'desc' },
    );
    expect(adminList.some((item) => item.publicCode === order.publicCode)).toBe(
      true,
    );
  });

  it('returns the same order when the checkout is retried with the same idempotency key', async () => {
    const customer = await prisma.customer.findFirstOrThrow({
      where: { email: 'cliente@example.com' },
    });
    const sku = await prisma.sku.findFirstOrThrow({
      where: { skuCode: 'ARD-UNO-R3' },
    });
    const account = await prisma.customerAccount.create({
      data: {
        customerId: customer.id,
        provider: CustomerAuthProvider.GOOGLE,
        providerSubject: 'integration-google-subject-repeat',
        email: 'cliente-repeat@example.com',
        emailVerified: true,
        active: true,
      },
    });
    const cart = await prisma.shoppingCart.create({
      data: {
        customerAccountId: account.id,
      },
    });

    await prisma.shoppingCartItem.create({
      data: {
        cartId: cart.id,
        skuId: sku.id,
        quantity: 1,
        unitPriceSnapshot: '12.50',
      },
    });

    await prisma.inventoryMovement.create({
      data: {
        skuId: sku.id,
        type: MovementType.ENTRADA,
        quantity: 5,
        reason: 'Stock extra para idempotencia de checkout',
      },
    });

    const payload = {
      customerAccountId: account.id,
      customerId: customer.id,
      idempotencyKey: 'checkout-int-repeat-001',
      contactPhone: '0981111111',
      shippingType: ShippingType.RETIRO,
      address: null,
      reference: null,
      notes: null,
      estimatedDelivery: {
        label: 'Listo para retiro hoy.',
        minHours: 1,
        maxHours: 2,
      },
    } as const;

    const firstOrder = await storefrontRepository.createWebOrder(payload);
    const repeatedOrder = await storefrontRepository.createWebOrder(payload);

    expect(repeatedOrder.id).toBe(firstOrder.id);
    expect(repeatedOrder.publicCode).toBe(firstOrder.publicCode);

    const orderCount = await prisma.order.count({
      where: {
        checkoutRequestKey: 'checkout-int-repeat-001',
      },
    });
    expect(orderCount).toBe(1);
  });
});
