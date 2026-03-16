import {
  Body,
  Controller,
  Get,
  Param,
  ParseBoolPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';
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
import { SkusService } from '../application/skus.service';
import { CreateSkuDto } from './dto/skus/create-sku.dto';
import { SkuListQueryDto } from './dto/skus/sku-list-query.dto';
import { SkuResponseDto } from './dto/skus/sku-response.dto';
import { UpdateSkuDto } from './dto/skus/update-sku.dto';

@ApiTags('SKUs')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, forbidden: true })
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('skus')
export class SkusController {
  constructor(
    private readonly skusService: SkusService,
    private readonly auditService: AuditService,
  ) {}

  @Get()
  @Roles(RoleName.ADMIN, RoleName.VENDEDOR, RoleName.BODEGA)
  @ApiQuery({ name: 'q', required: false, description: 'Busqueda simple preferida' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'productId', required: false })
  @ApiQuery({ name: 'active', required: false, description: 'true/false' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'size', required: false, description: 'Tamano de pagina preferido' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'sort', required: false, description: 'id | skuCode | active | published | referencePrice | minStock | createdAt' })
  @ApiQuery({ name: 'order', required: false, description: 'asc | desc' })
  @ApiOperation({ summary: 'Listar SKUs administrativos' })
  @ApiEnvelopeResponse(SkuResponseDto, {
    description: 'Listado paginado de SKUs',
    paginated: true,
    totalKey: 'totalItems',
  })
  @ApiErrorResponses({ badRequest: true })
  async findAll(@Query() query: SkuListQueryDto) {
    const pagination = resolveListQueryParams(query);
    return this.skusService.findAll({
      search: pagination.search,
      productId: query.productId,
      active: query.active,
      page: pagination.page,
      limit: pagination.limit,
      sort: query.sort,
      order: query.order,
    });
  }

  @Get(':id')
  @Roles(RoleName.ADMIN, RoleName.VENDEDOR, RoleName.BODEGA)
  @ApiOperation({ summary: 'Obtener detalle de SKU' })
  @ApiEnvelopeResponse(SkuResponseDto, {
    description: 'Detalle administrativo del SKU',
  })
  @ApiErrorResponses({ notFound: true })
  async findOne(@Param('id', ParseIdPipe) id: number) {
    return this.skusService.findOne(id);
  }

  @Post()
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Crear SKU' })
  @ApiEnvelopeResponse(SkuResponseDto, {
    description: 'SKU creado',
    status: 'created',
  })
  @ApiErrorResponses({ badRequest: true, conflict: true, notFound: true })
  async create(
    @Body() dto: CreateSkuDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const sku = await this.skusService.create(dto);
    await this.auditService.record({
      module: 'catalog',
      action: 'sku.create',
      entityType: 'sku',
      entityId: sku.id,
      summary: `SKU creado: ${sku.skuCode}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        productId: sku.productId,
        active: sku.active,
        published: sku.published,
      },
    });
    return sku;
  }

  @Patch(':id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Actualizar SKU' })
  @ApiEnvelopeResponse(SkuResponseDto, {
    description: 'SKU actualizado',
  })
  @ApiErrorResponses({ badRequest: true, conflict: true, notFound: true })
  async update(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateSkuDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const sku = await this.skusService.update(id, dto);
    await this.auditService.record({
      module: 'catalog',
      action: 'sku.update',
      entityType: 'sku',
      entityId: sku.id,
      summary: `SKU actualizado: ${sku.skuCode}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        productId: sku.productId,
        active: sku.active,
        published: sku.published,
      },
    });
    return sku;
  }

  @Patch(':id/activate')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Activar o desactivar SKU' })
  @ApiEnvelopeResponse(SkuResponseDto, {
    description: 'Estado operativo del SKU actualizado',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async activate(
    @Param('id', ParseIdPipe) id: number,
    @Body('active', ParseBoolPipe) active: boolean,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const sku = await this.skusService.setActive(id, active);
    await this.auditService.record({
      module: 'catalog',
      action: 'sku.activate',
      entityType: 'sku',
      entityId: sku.id,
      summary: `SKU ${active ? 'activado' : 'desactivado'}: ${sku.skuCode}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        productId: sku.productId,
        active: sku.active,
        published: sku.published,
      },
    });
    return sku;
  }

  @Patch(':id/publish')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Publicar o despublicar SKU' })
  @ApiEnvelopeResponse(SkuResponseDto, {
    description: 'Visibilidad publica del SKU actualizada',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async publish(
    @Param('id', ParseIdPipe) id: number,
    @Body('published', ParseBoolPipe) published: boolean,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const sku = await this.skusService.setPublished(id, published);
    await this.auditService.record({
      module: 'catalog',
      action: 'sku.publish',
      entityType: 'sku',
      entityId: sku.id,
      summary: `SKU ${published ? 'publicado' : 'retirado'}: ${sku.skuCode}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        productId: sku.productId,
        active: sku.active,
        published: sku.published,
      },
    });
    return sku;
  }
}
