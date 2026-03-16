import {
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { MovementType, RoleName } from '@prisma/client';
import { Request } from 'express';

import { AuthenticatedAdminUser } from '../../../common/auth/authenticated-user.types';
import { Roles } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ApiEnvelopeResponse } from '../../../common/swagger/api-envelope.decorators';
import { ApiErrorResponses } from '../../../common/swagger/api-error.decorators';
import { resolveListQueryParams } from '../../../common/utils/list-query';
import { resolveRequestId } from '../../../common/utils/request-context';
import { AuditService } from '../../audit/application/audit.service';
import { InventoryService } from '../application/inventory.service';
import { CreateAdjustmentDto } from './dto/create-adjustment.dto';
import { InventoryMovementQueryDto } from './dto/inventory-movement-query.dto';
import {
  InventoryMovementResponseDto,
  InventoryStockItemResponseDto,
} from './dto/inventory-response.dto';
import { InventoryStockQueryDto } from './dto/inventory-stock-query.dto';

@ApiTags('Inventory')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, forbidden: true })
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('inventory')
export class InventoryController {
  constructor(
    private readonly inventoryService: InventoryService,
    private readonly auditService: AuditService,
  ) {}

  @Get('stock')
  @Roles(RoleName.ADMIN, RoleName.VENDEDOR, RoleName.BODEGA)
  @ApiQuery({ name: 'q', required: false, description: 'Busqueda simple preferida' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'size', required: false, description: 'Tamano de pagina preferido' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'sort', required: false, description: 'skuCode | minStock | referencePrice | createdAt' })
  @ApiQuery({ name: 'order', required: false, description: 'asc | desc' })
  @ApiOperation({ summary: 'Consultar stock actual derivado de movimientos' })
  @ApiEnvelopeResponse(InventoryStockItemResponseDto, {
    description: 'Stock operativo paginado',
    paginated: true,
  })
  @ApiErrorResponses({ badRequest: true })
  async getStock(@Query() query: InventoryStockQueryDto) {
    const pagination = resolveListQueryParams(query);

    return this.inventoryService.getStock({
      search: pagination.search,
      page: pagination.page,
      limit: pagination.limit,
      sort: query.sort,
      order: query.order,
    });
  }

  @Get('movements')
  @Roles(RoleName.ADMIN, RoleName.VENDEDOR, RoleName.BODEGA)
  @ApiQuery({ name: 'skuId', required: false })
  @ApiQuery({ name: 'type', required: false, enum: MovementType })
  @ApiQuery({ name: 'from', required: false, description: 'ISO date' })
  @ApiQuery({ name: 'to', required: false, description: 'ISO date' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'size', required: false, description: 'Tamano de pagina preferido' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'sort', required: false, description: 'createdAt | quantity | type | skuId' })
  @ApiQuery({ name: 'order', required: false, description: 'asc | desc' })
  @ApiOperation({ summary: 'Consultar movimientos de inventario' })
  @ApiEnvelopeResponse(InventoryMovementResponseDto, {
    description: 'Movimientos de inventario paginados',
    paginated: true,
  })
  @ApiErrorResponses({ badRequest: true })
  async listMovements(@Query() query: InventoryMovementQueryDto) {
    const pagination = resolveListQueryParams(query);

    return this.inventoryService.listMovements({
      skuId: query.skuId,
      type: query.type,
      from: query.from,
      to: query.to,
      page: pagination.page,
      limit: pagination.limit,
      sort: query.sort,
      order: query.order,
    });
  }

  @Post('adjustments')
  @Roles(RoleName.ADMIN, RoleName.BODEGA)
  @ApiOperation({ summary: 'Crear ajuste manual de inventario' })
  @ApiEnvelopeResponse(InventoryMovementResponseDto, {
    description: 'Movimiento de ajuste creado',
    status: 'created',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description: 'Llave opcional para evitar ajustes duplicados por reintentos del backoffice.',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async createAdjustment(
    @Body() dto: CreateAdjustmentDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    const movement = await this.inventoryService.createAdjustment(
      {
        ...dto,
        createdById: user.id,
      },
      { idempotencyKey },
    );
    await this.auditService.record({
      module: 'inventory',
      action: 'inventory.adjustment.create',
      entityType: 'inventory_movement',
      entityId: movement.id,
      summary: `Ajuste de inventario sobre SKU ${movement.sku.skuCode}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        skuId: movement.skuId,
        quantity: movement.quantity,
        reasonCode: movement.reasonCode,
      },
    });
    return movement;
  }
}
