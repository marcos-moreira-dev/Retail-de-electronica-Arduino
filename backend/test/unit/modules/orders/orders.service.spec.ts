import { BadRequestException } from '@nestjs/common';
import { MovementType, OrderStatus } from '@prisma/client';

import { OrdersService } from '../../../../src/modules/orders/application/orders.service';

describe('OrdersService', () => {
  const repository = {
    findActiveCustomerById: jest.fn(),
    createDraftOrder: jest.fn(),
    findOrderByRequestKey: jest.fn(),
    countOrders: jest.fn(),
    findOrders: jest.fn(),
    findOrderByPublicCode: jest.fn(),
    findOrderById: jest.fn(),
    updateOrder: jest.fn(),
    createOrderItem: jest.fn(),
    updateOrderItem: jest.fn(),
    deleteOrderItem: jest.fn(),
    groupStockBySkuIds: jest.fn(),
    groupReservedQuantitiesBySkuIds: jest.fn(),
    updateStatus: jest.fn(),
    confirmOrderWithStockProtection: jest.fn(),
    findActiveSkuById: jest.fn(),
  };

  let service: OrdersService;

  beforeEach(() => {
    Object.values(repository).forEach((mockFn) => mockFn.mockReset());
    repository.findOrderByRequestKey.mockResolvedValue(null);
    service = new OrdersService(repository as any);
  });

  it('returns the existing order when the same idempotency key is retried', async () => {
    repository.findOrderByRequestKey.mockResolvedValue({ id: 91, status: OrderStatus.BORRADOR });

    const result = await service.create(
      {
        channel: 'WHATSAPP' as any,
        items: [{ skuId: 7, quantity: 1, estimatedPrice: 3.5 }],
      },
      { idempotencyKey: 'order-key-001' },
    );

    expect(repository.createDraftOrder).not.toHaveBeenCalled();
    expect(result).toEqual({ id: 91, status: OrderStatus.BORRADOR });
  });

  it('confirms an order and stamps confirmedAt', async () => {
    repository.findOrderById.mockResolvedValue({
      id: 1,
      status: OrderStatus.BORRADOR,
      notes: 'Pedido web',
      items: [{ id: 11, orderId: 1, skuId: 7, quantity: 2, estimatedPrice: null }],
      sale: null,
    });
    repository.groupStockBySkuIds.mockResolvedValue([
      { skuId: 7, type: MovementType.ENTRADA, _sum: { quantity: 5 } },
    ]);
    repository.groupReservedQuantitiesBySkuIds.mockResolvedValue([
      { skuId: 7, _sum: { quantity: 1 } },
    ]);
    repository.confirmOrderWithStockProtection.mockResolvedValue({
      id: 1,
      status: OrderStatus.CONFIRMADO,
    });

    await service.updateStatus(1, {
      status: OrderStatus.CONFIRMADO,
      reason: 'cliente confirma',
    });

    expect(repository.confirmOrderWithStockProtection).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        expectedCurrentStatus: OrderStatus.BORRADOR,
        notes: 'Pedido web\n[CONFIRMADO] cliente confirma',
        confirmedAt: expect.any(Date),
      }),
    );
  });

  it('rejects confirmation when available stock is insufficient', async () => {
    repository.findOrderById.mockResolvedValue({
      id: 1,
      status: OrderStatus.BORRADOR,
      notes: null,
      items: [{ id: 11, orderId: 1, skuId: 7, quantity: 4, estimatedPrice: null }],
      sale: null,
    });
    repository.groupStockBySkuIds.mockResolvedValue([
      { skuId: 7, type: MovementType.ENTRADA, _sum: { quantity: 5 } },
    ]);
    repository.groupReservedQuantitiesBySkuIds.mockResolvedValue([
      { skuId: 7, _sum: { quantity: 2 } },
    ]);

    await expect(
      service.updateStatus(1, { status: OrderStatus.CONFIRMADO }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.confirmOrderWithStockProtection).not.toHaveBeenCalled();
  });

  it('builds search filters for publicCode, customer and shipping fields', async () => {
    repository.countOrders.mockResolvedValue(0);
    repository.findOrders.mockResolvedValue([]);

    await service.findAll({
      search: 'WEB-20260306-000701',
      channel: 'WEB' as any,
      sort: 'checkoutPlacedAt',
      order: 'desc',
    });

    expect(repository.countOrders).toHaveBeenCalledWith(
      expect.objectContaining({
        channel: 'WEB',
        OR: expect.arrayContaining([
          expect.objectContaining({
            publicCode: expect.objectContaining({
              contains: 'WEB-20260306-000701',
            }),
          }),
          expect.objectContaining({
            customer: expect.objectContaining({
              is: expect.objectContaining({
                OR: expect.any(Array),
              }),
            }),
          }),
          expect.objectContaining({
            shipping: expect.objectContaining({
              is: expect.objectContaining({
                OR: expect.any(Array),
              }),
            }),
          }),
        ]),
      }),
    );
    expect(repository.findOrders).toHaveBeenCalledWith(
      expect.any(Object),
      1,
      20,
      { checkoutPlacedAt: 'desc' },
    );
  });

  it('finds order by publicCode for admin support', async () => {
    repository.findOrderByPublicCode.mockResolvedValue({
      id: 7,
      publicCode: 'WEB-20260306-000701',
      channel: 'WEB',
    });

    const result = await service.findByPublicCode('WEB-20260306-000701');

    expect(repository.findOrderByPublicCode).toHaveBeenCalledWith(
      'WEB-20260306-000701',
    );
    expect(result).toMatchObject({
      id: 7,
      publicCode: 'WEB-20260306-000701',
    });
  });
});
