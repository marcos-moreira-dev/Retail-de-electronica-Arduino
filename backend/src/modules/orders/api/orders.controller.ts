import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  OrderChannel,
  OrderStatus,
  RoleName,
  ShippingStatus,
  ShippingType,
} from '@prisma/client';
import { Request } from 'express';

import { AuthenticatedAdminUser } from '../../../common/auth/authenticated-user.types';
import { CurrentUser } from '../../../common/decorators/user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { ParseIdPipe } from '../../../common/pipes/parse-id.pipe';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ApiEnvelopeResponse } from '../../../common/swagger/api-envelope.decorators';
import { ApiErrorResponses } from '../../../common/swagger/api-error.decorators';
import { resolveListQueryParams } from '../../../common/utils/list-query';
import { resolveRequestId } from '../../../common/utils/request-context';
import { AuditService } from '../../audit/application/audit.service';
import { OrdersService } from '../application/orders.service';
import { AddOrderItemDto } from './dto/add-order-item.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderListQueryDto } from './dto/order-list-query.dto';
import {
  OrderDetailResponseDto,
  OrderListResponseDto,
} from './dto/order-response.dto';
import { UpdateOrderItemDto } from './dto/update-order-item.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

@ApiTags('Orders')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, forbidden: true })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN, RoleName.VENDEDOR)
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly auditService: AuditService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Crear pedido administrativo' })
  @ApiEnvelopeResponse(OrderDetailResponseDto, {
    description: 'Pedido creado',
    status: 'created',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description: 'Llave opcional para evitar pedidos duplicados por reintentos del backoffice.',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async create(
    @Body() dto: CreateOrderDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    const order = await this.ordersService.create(dto, { idempotencyKey });
    await this.auditService.record({
      module: 'orders',
      action: 'order.create',
      entityType: 'order',
      entityId: order.id,
      summary: `Pedido creado #${order.id}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        customerId: order.customerId ?? null,
        channel: order.channel,
        status: order.status,
      },
    });
    return order;
  }

  @Get()
  @ApiQuery({ name: 'q', required: false, description: 'Busqueda por publicCode, cliente, envio, SKU o notas' })
  @ApiQuery({ name: 'search', required: false, description: 'Alias legado de q' })
  @ApiQuery({ name: 'status', required: false, enum: OrderStatus })
  @ApiQuery({ name: 'channel', required: false, enum: OrderChannel })
  @ApiQuery({ name: 'customerId', required: false })
  @ApiQuery({ name: 'shippingType', required: false, enum: ShippingType })
  @ApiQuery({ name: 'shippingStatus', required: false, enum: ShippingStatus })
  @ApiQuery({ name: 'hasShipping', required: false, description: 'true | false' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'size', required: false, description: 'Tamano de pagina preferido' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'sort', required: false, description: 'createdAt | updatedAt | checkoutPlacedAt | status | channel' })
  @ApiQuery({ name: 'order', required: false, description: 'asc | desc' })
  @ApiOperation({ summary: 'Listar pedidos' })
  @ApiEnvelopeResponse(OrderListResponseDto, {
    description: 'Listado paginado de pedidos',
    paginated: true,
  })
  @ApiErrorResponses({ badRequest: true })
  async findAll(@Query() query: OrderListQueryDto) {
    const pagination = resolveListQueryParams(query);

    return this.ordersService.findAll({
      search: pagination.search,
      status: query.status,
      channel: query.channel,
      customerId: query.customerId,
      shippingType: query.shippingType,
      shippingStatus: query.shippingStatus,
      hasShipping: query.hasShipping,
      page: pagination.page,
      limit: pagination.limit,
      sort: query.sort,
      order: query.order,
    });
  }

  @Get('public-code/:publicCode')
  @ApiOperation({ summary: 'Obtener pedido por codigo publico del ecommerce' })
  @ApiEnvelopeResponse(OrderDetailResponseDto, {
    description: 'Detalle del pedido encontrado por publicCode',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async findByPublicCode(@Param('publicCode') publicCode: string) {
    return this.ordersService.findByPublicCode(publicCode);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de pedido' })
  @ApiEnvelopeResponse(OrderDetailResponseDto, {
    description: 'Detalle completo del pedido',
  })
  @ApiErrorResponses({ notFound: true })
  async findOne(@Param('id', ParseIdPipe) id: number) {
    return this.ordersService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar datos generales del pedido' })
  @ApiEnvelopeResponse(OrderDetailResponseDto, {
    description: 'Pedido actualizado',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async update(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateOrderDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const order = await this.ordersService.update(id, dto);
    await this.auditService.record({
      module: 'orders',
      action: 'order.update',
      entityType: 'order',
      entityId: order.id,
      summary: `Pedido actualizado #${order.id}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        customerId: order.customerId ?? null,
        channel: order.channel,
        status: order.status,
      },
    });
    return order;
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Cambiar estado del pedido' })
  @ApiEnvelopeResponse(OrderDetailResponseDto, {
    description: 'Pedido con estado actualizado',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async updateStatus(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const order = await this.ordersService.updateStatus(id, dto);
    await this.auditService.record({
      module: 'orders',
      action: 'order.status.update',
      entityType: 'order',
      entityId: order.id,
      summary: `Pedido #${order.id} cambiado a ${order.status}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        status: order.status,
        reason: dto.reason ?? null,
        confirmedAt: order.confirmedAt ? order.confirmedAt.toISOString() : null,
        shippedAt: order.shippedAt ? order.shippedAt.toISOString() : null,
        deliveredAt: order.deliveredAt ? order.deliveredAt.toISOString() : null,
        cancelledAt: order.cancelledAt ? order.cancelledAt.toISOString() : null,
      },
    });
    return order;
  }

  @Post(':id/items')
  @ApiOperation({ summary: 'Agregar item al pedido' })
  @ApiEnvelopeResponse(OrderDetailResponseDto, {
    description: 'Pedido con item agregado',
    status: 'created',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async addItem(@Param('id', ParseIdPipe) id: number, @Body() dto: AddOrderItemDto) {
    return this.ordersService.addItem(id, dto);
  }

  @Patch(':id/items/:itemId')
  @ApiOperation({ summary: 'Actualizar item del pedido' })
  @ApiEnvelopeResponse(OrderDetailResponseDto, {
    description: 'Pedido con item actualizado',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async updateItem(
    @Param('id', ParseIdPipe) id: number,
    @Param('itemId', ParseIdPipe) itemId: number,
    @Body() dto: UpdateOrderItemDto,
  ) {
    return this.ordersService.updateItem(id, itemId, dto);
  }

  @Delete(':id/items/:itemId')
  @ApiOperation({ summary: 'Eliminar item del pedido' })
  @ApiEnvelopeResponse(OrderDetailResponseDto, {
    description: 'Pedido con item eliminado',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async deleteItem(
    @Param('id', ParseIdPipe) id: number,
    @Param('itemId', ParseIdPipe) itemId: number,
  ) {
    return this.ordersService.deleteItem(id, itemId);
  }
}
