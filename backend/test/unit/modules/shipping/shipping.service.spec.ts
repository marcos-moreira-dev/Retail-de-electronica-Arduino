import { BadRequestException, NotFoundException } from '@nestjs/common';
import { OrderStatus, ShippingStatus, ShippingType } from '@prisma/client';
import { ShippingService } from '../../../../src/modules/shipping/application/shipping.service';

describe('ShippingService', () => {
  const shippingRepository = {
    findOrderForCreate: jest.fn(),
    findOrderForUpdate: jest.fn(),
    findShippingByOrderId: jest.fn(),
    createForOrder: jest.fn(),
    updateForOrder: jest.fn(),
  };

  const service = new ShippingService(shippingRepository as any);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects ENVIO without address', async () => {
    shippingRepository.findOrderForCreate.mockResolvedValue({
      id: 10,
      status: OrderStatus.CONFIRMADO,
      shipping: null,
    });

    await expect(
      service.createForOrder(10, {
        type: ShippingType.ENVIO,
        contact: 'Marcos',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects ENVIO without contact', async () => {
    shippingRepository.findOrderForCreate.mockResolvedValue({
      id: 10,
      status: OrderStatus.CONFIRMADO,
      shipping: null,
    });

    await expect(
      service.createForOrder(10, {
        type: ShippingType.ENVIO,
        address: 'Guayaquil, Alborada',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('creates RETIRO without requiring address', async () => {
    shippingRepository.findOrderForCreate.mockResolvedValue({
      id: 10,
      status: OrderStatus.CONFIRMADO,
      shipping: null,
    });
    shippingRepository.createForOrder.mockResolvedValue({
      id: 50,
      orderId: 10,
      type: ShippingType.RETIRO,
      status: ShippingStatus.PENDIENTE,
      address: null,
    });

    const result = await service.createForOrder(10, {
      type: ShippingType.RETIRO,
      contact: 'Marcos',
    });

    expect(shippingRepository.createForOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        orderId: 10,
        type: ShippingType.RETIRO,
        address: null,
      }),
    );
    expect(result).toMatchObject({
      id: 50,
      type: ShippingType.RETIRO,
    });
  });

  it('returns the existing shipping when the same idempotency key is retried', async () => {
    shippingRepository.findOrderForCreate.mockResolvedValue({
      id: 10,
      status: OrderStatus.CONFIRMADO,
      shipping: {
        id: 50,
        orderId: 10,
        requestKey: 'shipping-key-001',
      },
    });
    shippingRepository.findShippingByOrderId.mockResolvedValue({
      id: 50,
      orderId: 10,
      requestKey: 'shipping-key-001',
      type: ShippingType.RETIRO,
    });

    const result = await service.createForOrder(
      10,
      {
        type: ShippingType.RETIRO,
      },
      { idempotencyKey: 'shipping-key-001' },
    );

    expect(shippingRepository.createForOrder).not.toHaveBeenCalled();
    expect(result).toMatchObject({ id: 50, orderId: 10 });
  });

  it('rejects invalid status transition', async () => {
    shippingRepository.findOrderForUpdate.mockResolvedValue({
      id: 10,
      status: OrderStatus.CONFIRMADO,
      shipping: {
        id: 50,
        orderId: 10,
        type: ShippingType.ENVIO,
        status: ShippingStatus.PENDIENTE,
        address: 'Guayaquil',
      },
    });

    await expect(
      service.updateForOrder(10, {
        status: ShippingStatus.ENTREGADO,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('throws when order does not exist', async () => {
    shippingRepository.findOrderForCreate.mockResolvedValue(null);

    await expect(
      service.createForOrder(999, {
        type: ShippingType.RETIRO,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
