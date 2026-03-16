import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  OrderStatus,
  Prisma,
  ShippingStatus,
  ShippingType,
} from '@prisma/client';

import { CreateShippingDto } from '../api/dto/create-shipping.dto';
import { UpdateShippingDto } from '../api/dto/update-shipping.dto';
import { ShippingRepository } from '../infrastructure/shipping.repository';

@Injectable()
export class ShippingService {
  constructor(private readonly shippingRepository: ShippingRepository) {}

  private assertOrderAllowsShipping(orderStatus: OrderStatus) {
    if (orderStatus === OrderStatus.CANCELADO) {
      throw new BadRequestException('Cannot manage shipping for canceled orders');
    }
    if (orderStatus === OrderStatus.ENTREGADO) {
      throw new BadRequestException(
        'Cannot manage shipping for delivered orders',
      );
    }
  }

  private validateDeliveryRequirements(
    type: ShippingType,
    address?: string | null,
    contact?: string | null,
  ) {
    if (type === ShippingType.ENVIO) {
      const addr = (address ?? '').trim();
      if (!addr) {
        throw new BadRequestException(
          'Address is required when shipping type is ENVIO',
        );
      }

      const recipientContact = (contact ?? '').trim();
      if (!recipientContact) {
        throw new BadRequestException(
          'Contact is required when shipping type is ENVIO',
        );
      }
    }
  }

  private validateStatusTransition(
    current: ShippingStatus,
    next: ShippingStatus,
  ) {
    const allowed: Record<ShippingStatus, ShippingStatus[]> = {
      [ShippingStatus.PENDIENTE]: [ShippingStatus.EN_RUTA],
      [ShippingStatus.EN_RUTA]: [ShippingStatus.ENTREGADO],
      [ShippingStatus.ENTREGADO]: [],
    };

    if (!allowed[current].includes(next)) {
      throw new BadRequestException(
        `Invalid shipping status transition: ${current} -> ${next}`,
      );
    }
  }

  /**
   * Crea el shipping de un pedido y reutiliza el registro existente cuando el mismo POST llega con
   * la misma llave de idempotencia, evitando duplicados o errores ruidosos por retries de red/UI.
   */
  async createForOrder(
    orderId: number,
    dto: CreateShippingDto,
    options?: { idempotencyKey?: string | null },
  ) {
    const order = await this.shippingRepository.findOrderForCreate(orderId);

    if (!order) throw new NotFoundException(`Order not found: ${orderId}`);

    this.assertOrderAllowsShipping(order.status);

    const idempotencyKey = options?.idempotencyKey?.trim() || null;

    if (order.shipping) {
      if (idempotencyKey && order.shipping.requestKey === idempotencyKey) {
        const existingShipping = await this.shippingRepository.findShippingByOrderId(
          orderId,
        );
        if (existingShipping) {
          return existingShipping;
        }
      }

      throw new BadRequestException('Shipping already exists for this order');
    }

    const type = dto.type ?? ShippingType.ENVIO;
    this.validateDeliveryRequirements(type, dto.address ?? null, dto.contact ?? null);

    const shippingData: Prisma.ShippingUncheckedCreateInput = {
      orderId,
      requestKey: idempotencyKey,
      type,
      address: dto.address?.trim() || null,
      reference: dto.reference?.trim() || null,
      contact: dto.contact?.trim() || null,
    };

    try {
      return await this.shippingRepository.createForOrder(shippingData);
    } catch (error) {
      if (
        idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existingShipping = await this.shippingRepository.findShippingByOrderId(
          orderId,
        );
        if (existingShipping?.requestKey === idempotencyKey) {
          return existingShipping;
        }
      }

      throw error;
    }
  }

  async updateForOrder(orderId: number, dto: UpdateShippingDto) {
    const order = await this.shippingRepository.findOrderForUpdate(orderId);

    if (!order) throw new NotFoundException(`Order not found: ${orderId}`);

    this.assertOrderAllowsShipping(order.status);

    if (!order.shipping) {
      throw new NotFoundException('Shipping not found for this order');
    }

    const currentShipping = order.shipping;

    if (dto.status && dto.status !== currentShipping.status) {
      this.validateStatusTransition(currentShipping.status, dto.status);
    }

    const finalType = dto.type ?? currentShipping.type;
    const finalAddress =
      dto.address !== undefined ? dto.address?.trim() || null : currentShipping.address;
    const finalContact =
      dto.contact !== undefined ? dto.contact?.trim() || null : currentShipping.contact;

    this.validateDeliveryRequirements(finalType, finalAddress, finalContact);

    const updateData: Prisma.ShippingUpdateInput = {
      type: dto.type ?? undefined,
      status: dto.status ?? undefined,
      address: dto.address !== undefined ? dto.address?.trim() || null : undefined,
      reference:
        dto.reference !== undefined ? dto.reference?.trim() || null : undefined,
      contact: dto.contact !== undefined ? dto.contact?.trim() || null : undefined,
    };

    return this.shippingRepository.updateForOrder(orderId, updateData);
  }
}
