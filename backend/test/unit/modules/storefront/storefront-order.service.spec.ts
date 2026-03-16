import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma, ShippingType } from '@prisma/client';

import { StorefrontOrderService } from '../../../../src/modules/storefront/application/storefront-order.service';
import {
  DomainStateConflictError,
  InventoryAvailabilityConflictError,
} from '../../../../src/modules/shared/application/transaction-guard.errors';

describe('StorefrontOrderService', () => {
  const repository = {
    findActiveAccountById: jest.fn(),
    findCartByCustomerAccountId: jest.fn(),
    groupStockBySkuIds: jest.fn(),
    groupReservedQuantitiesBySkuIds: jest.fn(),
    createWebOrder: jest.fn(),
    countWebOrdersByCustomer: jest.fn(),
    findWebOrdersByCustomer: jest.fn(),
    findWebOrderByPublicCode: jest.fn(),
    findWebOrderByCheckoutRequestKey: jest.fn(),
  };
  const renderer = {
    renderHtml: jest.fn(),
    renderPdf: jest.fn(),
  };

  let service: StorefrontOrderService;

  beforeEach(() => {
    jest.clearAllMocks();
    repository.findWebOrderByCheckoutRequestKey.mockResolvedValue(null);
    service = new StorefrontOrderService(repository as any, renderer as any);
  });

  it('creates a persisted WEB order from storefront cart', async () => {
    repository.findActiveAccountById.mockResolvedValue({
      id: 4,
      customerId: 10,
      customer: {
        id: 10,
        fullName: 'Marcos Moreira',
        email: 'marcos@example.com',
        phone: null,
      },
    });
    repository.findCartByCustomerAccountId.mockResolvedValue({
      id: 1,
      items: [
        {
          skuId: 100,
          quantity: 2,
          unitPriceSnapshot: new Prisma.Decimal(3.5),
          sku: {
            id: 100,
            skuCode: 'HC-SR04-ORIG',
            referencePrice: new Prisma.Decimal(3.5),
            product: { id: 50, name: 'Sensor HC-SR04' },
          },
        },
      ],
    });
    repository.createWebOrder.mockResolvedValue({
      id: 701,
      publicCode: 'WEB-20260306-000701',
      channel: 'WEB',
      status: 'CONFIRMADO',
      notes: 'Entregar en horario de oficina',
      createdAt: new Date('2026-03-06T22:30:00.000Z'),
      confirmedAt: new Date('2026-03-06T22:30:00.000Z'),
      customer: {
        id: 10,
        fullName: 'Marcos Moreira',
        email: 'marcos@example.com',
        phone: '0999999999',
      },
      shipping: {
        type: ShippingType.ENVIO,
        status: 'PENDIENTE',
        address: 'Guayaquil, Alborada etapa 3',
        reference: 'Casa esquinera',
        contact: '0999999999',
        contactEmail: null,
        estimatedDeliveryLabel: 'Entrega hipotetica dentro de 6 a 24 horas en Guayaquil.',
        estimatedMinHours: 6,
        estimatedMaxHours: 24,
      },
      items: [
        {
          skuId: 100,
          quantity: 2,
          estimatedPrice: new Prisma.Decimal(3.5),
          sku: {
            skuCode: 'HC-SR04-ORIG',
            product: { name: 'Sensor HC-SR04' },
          },
        },
      ],
    });

    const result = await service.checkout(4, {
      contactPhone: '0999999999',
      shippingType: ShippingType.ENVIO,
      address: 'Guayaquil, Alborada etapa 3',
      reference: 'Casa esquinera',
      notes: 'Entregar en horario de oficina',
    }, {
      idempotencyKey: 'checkout-key-001',
    });

    expect(repository.createWebOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        customerAccountId: 4,
        customerId: 10,
        idempotencyKey: 'checkout-key-001',
        shippingType: ShippingType.ENVIO,
      }),
    );
    expect(result).toMatchObject({
      id: 701,
      publicCode: 'WEB-20260306-000701',
      channel: 'WEB',
      shipping: {
        type: ShippingType.ENVIO,
      },
      totals: {
        total: '7.00',
      },
    });
  });

  it('rejects checkout when cart is empty', async () => {
    repository.findActiveAccountById.mockResolvedValue({
      id: 4,
      customerId: 10,
      customer: { id: 10 },
    });
    repository.findCartByCustomerAccountId.mockResolvedValue({
      id: 1,
      items: [],
    });

    await expect(
      service.checkout(4, {
        contactPhone: '0999999999',
        shippingType: ShippingType.RETIRO,
      }, {
        idempotencyKey: 'checkout-key-002',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects checkout when effective stock is insufficient', async () => {
    repository.findActiveAccountById.mockResolvedValue({
      id: 4,
      customerId: 10,
      customer: { id: 10 },
    });
    repository.findCartByCustomerAccountId.mockResolvedValue({
      id: 1,
      items: [
        {
          skuId: 100,
          quantity: 2,
          unitPriceSnapshot: new Prisma.Decimal(3.5),
          sku: {
            id: 100,
            skuCode: 'HC-SR04-ORIG',
            referencePrice: new Prisma.Decimal(3.5),
            product: { id: 50, name: 'Sensor HC-SR04' },
          },
        },
      ],
    });
    repository.createWebOrder.mockRejectedValue(
      new InventoryAvailabilityConflictError(
        'Insufficient stock for storefront checkout skuId=100',
      ),
    );

    await expect(
      service.checkout(4, {
        contactPhone: '0999999999',
        shippingType: ShippingType.RETIRO,
      }, {
        idempotencyKey: 'checkout-key-003',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('uses saved profile defaults when checkout omits phone and address', async () => {
    repository.findActiveAccountById.mockResolvedValue({
      id: 4,
      customerId: 10,
      customer: {
        id: 10,
        fullName: 'Marcos Moreira',
        email: 'marcos@example.com',
        phone: '0999999999',
        address: 'Guayaquil, Alborada etapa 3',
      },
    });
    repository.findCartByCustomerAccountId.mockResolvedValue({
      id: 1,
      items: [
        {
          skuId: 100,
          quantity: 1,
          unitPriceSnapshot: new Prisma.Decimal(3.5),
          sku: {
            id: 100,
            skuCode: 'HC-SR04-ORIG',
            referencePrice: new Prisma.Decimal(3.5),
            product: { id: 50, name: 'Sensor HC-SR04' },
          },
        },
      ],
    });
    repository.createWebOrder.mockResolvedValue({
      id: 702,
      publicCode: 'WEB-20260306-000702',
      channel: 'WEB',
      status: 'CONFIRMADO',
      notes: null,
      createdAt: new Date('2026-03-06T22:35:00.000Z'),
      checkoutPlacedAt: new Date('2026-03-06T22:35:00.000Z'),
      confirmedAt: new Date('2026-03-06T22:35:00.000Z'),
      packedAt: null,
      shippedAt: null,
      deliveredAt: null,
      cancelledAt: null,
      customer: {
        id: 10,
        fullName: 'Marcos Moreira',
        email: 'marcos@example.com',
        phone: '0999999999',
      },
      shipping: {
        type: ShippingType.ENVIO,
        status: 'PENDIENTE',
        address: 'Guayaquil, Alborada etapa 3',
        reference: null,
        contact: '0999999999',
        contactEmail: 'marcos@example.com',
        estimatedDeliveryLabel: 'Entrega hipotetica dentro de 6 a 24 horas en Guayaquil.',
        estimatedMinHours: 6,
        estimatedMaxHours: 24,
      },
      items: [
        {
          skuId: 100,
          quantity: 1,
          estimatedPrice: new Prisma.Decimal(3.5),
          sku: {
            skuCode: 'HC-SR04-ORIG',
            product: { name: 'Sensor HC-SR04' },
          },
        },
      ],
    });

    const result = await service.checkout(4, {
      shippingType: ShippingType.ENVIO,
    }, {
      idempotencyKey: 'checkout-key-004',
    });

    expect(repository.createWebOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        contactPhone: '0999999999',
        address: 'Guayaquil, Alborada etapa 3',
      }),
    );
    expect(result.timeline).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          key: 'checkout_placed',
          completed: true,
        }),
      ]),
    );
  });

  it('maps cart concurrency changes to conflict exceptions', async () => {
    repository.findActiveAccountById.mockResolvedValue({
      id: 4,
      customerId: 10,
      customer: {
        id: 10,
        fullName: 'Marcos Moreira',
        email: 'marcos@example.com',
        phone: '0999999999',
        addresses: [],
      },
    });
    repository.findCartByCustomerAccountId.mockResolvedValue({
      id: 1,
      items: [
        {
          skuId: 100,
          quantity: 1,
          unitPriceSnapshot: new Prisma.Decimal(3.5),
          sku: {
            id: 100,
            skuCode: 'HC-SR04-ORIG',
            referencePrice: new Prisma.Decimal(3.5),
            product: { id: 50, name: 'Sensor HC-SR04' },
          },
        },
      ],
    });
    repository.createWebOrder.mockRejectedValue(
      new DomainStateConflictError(
        'El carrito cambio durante el checkout. Refresca la pagina y vuelve a intentarlo.',
      ),
    );

    await expect(
      service.checkout(4, {
        contactPhone: '0999999999',
        shippingType: ShippingType.RETIRO,
      }, {
        idempotencyKey: 'checkout-key-005',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('returns the already created order when the same idempotency key is retried', async () => {
    repository.findActiveAccountById.mockResolvedValue({
      id: 4,
      customerId: 10,
      customer: {
        id: 10,
        fullName: 'Marcos Moreira',
        email: 'marcos@example.com',
        phone: '0999999999',
        addresses: [],
      },
    });
    repository.findWebOrderByCheckoutRequestKey.mockResolvedValue({
      id: 777,
      publicCode: 'WEB-20260314-000777',
      channel: 'WEB',
      status: 'CONFIRMADO',
      notes: null,
      createdAt: new Date('2026-03-14T19:00:00.000Z'),
      checkoutPlacedAt: new Date('2026-03-14T19:00:00.000Z'),
      confirmedAt: new Date('2026-03-14T19:00:00.000Z'),
      packedAt: null,
      shippedAt: null,
      deliveredAt: null,
      cancelledAt: null,
      customer: {
        id: 10,
        fullName: 'Marcos Moreira',
        email: 'marcos@example.com',
        phone: '0999999999',
      },
      shipping: {
        type: ShippingType.RETIRO,
        status: 'PENDIENTE',
        address: null,
        reference: null,
        contact: '0999999999',
        contactEmail: 'marcos@example.com',
        estimatedDeliveryLabel: 'Listo para retiro hoy.',
        estimatedMinHours: 1,
        estimatedMaxHours: 2,
      },
      items: [
        {
          skuId: 100,
          quantity: 1,
          estimatedPrice: new Prisma.Decimal(3.5),
          sku: {
            skuCode: 'HC-SR04-ORIG',
            product: { name: 'Sensor HC-SR04' },
          },
        },
      ],
    });

    const result = await service.checkout(
      4,
      {
        contactPhone: '0999999999',
        shippingType: ShippingType.RETIRO,
      },
      {
        idempotencyKey: 'checkout-key-006',
      },
    );

    expect(repository.createWebOrder).not.toHaveBeenCalled();
    expect(result.publicCode).toBe('WEB-20260314-000777');
  });
});
