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
import { PurchaseStatus, RoleName } from '@prisma/client';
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
import { PurchasesService } from '../application/purchases.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { PurchaseListQueryDto } from './dto/purchase-list-query.dto';
import {
  PurchaseDetailResponseDto,
  PurchaseListResponseDto,
} from './dto/purchase-response.dto';
import { UpdatePurchaseStatusDto } from './dto/update-purchase-status.dto';

@ApiTags('Purchases')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, forbidden: true })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN, RoleName.BODEGA)
@Controller('purchases')
export class PurchasesController {
  constructor(
    private readonly purchasesService: PurchasesService,
    private readonly auditService: AuditService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Registrar compra' })
  @ApiEnvelopeResponse(PurchaseDetailResponseDto, {
    description: 'Compra creada',
    status: 'created',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description: 'Llave opcional para evitar compras duplicadas por reintentos del backoffice.',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async create(
    @Body() dto: CreatePurchaseDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    const purchase = await this.purchasesService.create(
      {
        ...dto,
        createdById: user.id,
      },
      { idempotencyKey },
    );
    await this.auditService.record({
      module: 'purchases',
      action: 'purchase.create',
      entityType: 'purchase',
      entityId: purchase.id,
      summary: `Compra registrada #${purchase.id}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        supplierId: purchase.supplierId,
        status: purchase.status,
        itemCount: purchase.items?.length ?? dto.items.length,
      },
    });
    return purchase;
  }

  @Get()
  @ApiQuery({ name: 'status', required: false, enum: PurchaseStatus })
  @ApiQuery({ name: 'supplierId', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'size', required: false, description: 'Tamano de pagina preferido' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'sort', required: false, description: 'createdAt | updatedAt | status | receivedAt' })
  @ApiQuery({ name: 'order', required: false, description: 'asc | desc' })
  @ApiOperation({ summary: 'Listar compras' })
  @ApiEnvelopeResponse(PurchaseListResponseDto, {
    description: 'Listado paginado de compras',
    paginated: true,
  })
  @ApiErrorResponses({ badRequest: true })
  async findAll(@Query() query: PurchaseListQueryDto) {
    const pagination = resolveListQueryParams(query);

    return this.purchasesService.findAll({
      status: query.status,
      supplierId: query.supplierId,
      page: pagination.page,
      limit: pagination.limit,
      sort: query.sort,
      order: query.order,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de compra' })
  @ApiEnvelopeResponse(PurchaseDetailResponseDto, {
    description: 'Detalle completo de la compra',
  })
  @ApiErrorResponses({ notFound: true })
  async findOne(@Param('id', ParseIdPipe) id: number) {
    return this.purchasesService.findOne(id);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Cambiar estado de compra' })
  @ApiEnvelopeResponse(PurchaseDetailResponseDto, {
    description: 'Compra con estado actualizado',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async updateStatus(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdatePurchaseStatusDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const purchase = await this.purchasesService.updateStatus(id, dto, user.id);
    await this.auditService.record({
      module: 'purchases',
      action: 'purchase.status.update',
      entityType: 'purchase',
      entityId: purchase.id,
      summary: `Compra #${purchase.id} cambiada a ${purchase.status}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        status: purchase.status,
        receivedAt: purchase.receivedAt ? purchase.receivedAt.toISOString() : null,
        reason: dto.reason ?? null,
      },
    });
    return purchase;
  }
}
