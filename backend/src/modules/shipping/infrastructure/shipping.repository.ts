import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class ShippingRepository {
  constructor(private readonly prisma: PrismaService) {}

  findOrderForCreate(orderId: number) {
    return this.prisma.order.findUnique({
      where: { id: orderId },
      include: { shipping: true, customer: true, items: true },
    });
  }

  findOrderForUpdate(orderId: number) {
    return this.prisma.order.findUnique({
      where: { id: orderId },
      include: { shipping: true },
    });
  }

  /**
   * Rehidrata el shipping persistido con el mismo include del flujo de creacion para que un retry
   * idempotente devuelva exactamente la misma forma de respuesta que el primer POST exitoso.
   */
  findShippingByOrderId(orderId: number) {
    return this.prisma.shipping.findUnique({
      where: { orderId },
      include: {
        order: {
          include: {
            customer: true,
            items: true,
          },
        },
      },
    });
  }

  createForOrder(data: Prisma.ShippingUncheckedCreateInput) {
    return this.prisma.shipping.create({
      data,
      include: {
        order: {
          include: {
            customer: true,
            items: true,
          },
        },
      },
    });
  }

  updateForOrder(orderId: number, data: Prisma.ShippingUpdateInput) {
    return this.prisma.shipping.update({
      where: { orderId },
      data,
      include: {
        order: {
          include: {
            customer: true,
            items: true,
          },
        },
      },
    });
  }
}
