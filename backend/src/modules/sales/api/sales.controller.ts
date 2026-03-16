import {
  Body,
  Controller,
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
import { RoleName, SaleStatus } from '@prisma/client';
import { Request } from 'express';

import { AuthenticatedAdminUser } from '../../../common/auth/authenticated-user.types';
import { Roles } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { ParseIdPipe } from '../../../common/pipes/parse-id.pipe';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ApiEnvelopeResponse } from '../../../common/swagger/api-envelope.decorators';
import { ApiErrorResponses } from '../../../common/swagger/api-error.decorators';
import { resolveListQueryParams } from '../../../common/utils/list-query';
import { resolveRequestId } from '../../../common/utils/request-context';
import { AuditService } from '../../audit/application/audit.service';
import { SalesService } from '../application/sales.service';
import { AddPaymentDto } from './dto/add-payment.dto';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SaleListQueryDto } from './dto/sale-list-query.dto';
import { SaleDetailResponseDto, SaleListResponseDto } from './dto/sale-response.dto';
import { UpdateSaleStatusDto } from './dto/update-sale-status.dto';

@ApiTags('Sales')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, forbidden: true })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN, RoleName.VENDEDOR)
@Controller('sales')
export class SalesController {
  constructor(
    private readonly salesService: SalesService,
    private readonly auditService: AuditService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Registrar venta' })
  @ApiEnvelopeResponse(SaleDetailResponseDto, {
    description: 'Venta creada',
    status: 'created',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description: 'Llave opcional para evitar ventas duplicadas por reintentos del backoffice.',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async create(
    @Body() dto: CreateSaleDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    const sale = await this.salesService.create(
      {
        ...dto,
        createdById: user.id,
      },
      { idempotencyKey },
    );
    await this.auditService.record({
      module: 'sales',
      action: 'sale.create',
      entityType: 'sale',
      entityId: sale.id,
      summary: `Venta registrada #${sale.id}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        customerId: sale.customerId ?? null,
        orderId: sale.orderId ?? null,
        status: sale.status,
        itemCount: sale.items?.length ?? dto.items.length,
      },
    });
    return sale;
  }

  @Get()
  @ApiQuery({ name: 'status', required: false, enum: SaleStatus })
  @ApiQuery({ name: 'from', required: false, description: 'ISO date' })
  @ApiQuery({ name: 'to', required: false, description: 'ISO date' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'size', required: false, description: 'Tamano de pagina preferido' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'sort', required: false, description: 'createdAt | updatedAt | status | closedAt' })
  @ApiQuery({ name: 'order', required: false, description: 'asc | desc' })
  @ApiOperation({ summary: 'Listar ventas' })
  @ApiEnvelopeResponse(SaleListResponseDto, {
    description: 'Listado paginado de ventas',
    paginated: true,
  })
  @ApiErrorResponses({ badRequest: true })
  async findAll(@Query() query: SaleListQueryDto) {
    const pagination = resolveListQueryParams(query);

    return this.salesService.findAll({
      status: query.status,
      from: query.from,
      to: query.to,
      page: pagination.page,
      limit: pagination.limit,
      sort: query.sort,
      order: query.order,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de venta' })
  @ApiEnvelopeResponse(SaleDetailResponseDto, {
    description: 'Detalle completo de la venta',
  })
  @ApiErrorResponses({ notFound: true })
  async findOne(@Param('id', ParseIdPipe) id: number) {
    return this.salesService.findOne(id);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Cambiar estado de la venta' })
  @ApiEnvelopeResponse(SaleDetailResponseDto, {
    description: 'Venta con estado actualizado',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async updateStatus(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateSaleStatusDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const sale = await this.salesService.updateStatus(id, dto);
    await this.auditService.record({
      module: 'sales',
      action: 'sale.status.update',
      entityType: 'sale',
      entityId: sale.id,
      summary: `Venta #${sale.id} cambiada a ${sale.status}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        status: sale.status,
        closedAt: sale.closedAt ? sale.closedAt.toISOString() : null,
        reason: dto.reason ?? null,
      },
    });
    return sale;
  }

  @Post(':id/payments')
  @ApiOperation({ summary: 'Agregar pago a una venta' })
  @ApiEnvelopeResponse(SaleDetailResponseDto, {
    description: 'Venta con pagos actualizados',
    status: 'created',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description: 'Llave opcional para evitar pagos duplicados sobre la misma venta.',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async addPayment(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: AddPaymentDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    const sale = await this.salesService.addPayment(id, dto, { idempotencyKey });
    await this.auditService.record({
      module: 'sales',
      action: 'sale.payment.add',
      entityType: 'sale',
      entityId: sale.id,
      summary: `Pago agregado a venta #${sale.id}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        method: dto.method,
        amount: dto.amount,
        reference: dto.reference ?? null,
      },
    });
    return sale;
  }
}
