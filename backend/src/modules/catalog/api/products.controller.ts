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
import { ProductsService } from '../application/products.service';
import { CreateProductDto } from './dto/products/create-product.dto';
import { ProductListQueryDto } from './dto/products/product-list-query.dto';
import {
  ProductDetailResponseDto,
  ProductSummaryResponseDto,
} from './dto/products/product-response.dto';
import { UpdateProductDto } from './dto/products/update-product.dto';

@ApiTags('Products')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, forbidden: true })
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('products')
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
    private readonly auditService: AuditService,
  ) {}

  @Get()
  @Roles(RoleName.ADMIN, RoleName.VENDEDOR, RoleName.BODEGA)
  @ApiQuery({ name: 'q', required: false, description: 'Busqueda simple preferida' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'categoryId', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'size', required: false, description: 'Tamano de pagina preferido' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'sort', required: false, description: 'id | name | active | published | createdAt' })
  @ApiQuery({ name: 'order', required: false, description: 'asc | desc' })
  @ApiOperation({ summary: 'Listar productos administrativos' })
  @ApiEnvelopeResponse(ProductSummaryResponseDto, {
    description: 'Listado paginado de productos',
    paginated: true,
    totalKey: 'totalItems',
  })
  @ApiErrorResponses({ badRequest: true })
  async findAll(@Query() query: ProductListQueryDto) {
    const pagination = resolveListQueryParams(query);

    return this.productsService.findAll({
      search: pagination.search,
      categoryId: query.categoryId,
      page: pagination.page,
      limit: pagination.limit,
      sort: query.sort,
      order: query.order,
    });
  }

  @Get(':id')
  @Roles(RoleName.ADMIN, RoleName.VENDEDOR, RoleName.BODEGA)
  @ApiOperation({ summary: 'Obtener detalle de producto' })
  @ApiEnvelopeResponse(ProductDetailResponseDto, {
    description: 'Detalle administrativo del producto',
  })
  @ApiErrorResponses({ notFound: true })
  async findOne(@Param('id', ParseIdPipe) id: number) {
    return this.productsService.findOne(id);
  }

  @Post()
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Crear producto' })
  @ApiEnvelopeResponse(ProductSummaryResponseDto, {
    description: 'Producto creado',
    status: 'created',
  })
  @ApiErrorResponses({ badRequest: true, conflict: true, notFound: true })
  async create(
    @Body() dto: CreateProductDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const product = await this.productsService.create(dto);
    await this.auditService.record({
      module: 'catalog',
      action: 'product.create',
      entityType: 'product',
      entityId: product.id,
      summary: `Producto creado: ${product.name}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        categoryId: product.categoryId,
        active: product.active,
        published: product.published,
      },
    });
    return product;
  }

  @Patch(':id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Actualizar producto' })
  @ApiEnvelopeResponse(ProductSummaryResponseDto, {
    description: 'Producto actualizado',
  })
  @ApiErrorResponses({ badRequest: true, conflict: true, notFound: true })
  async update(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const product = await this.productsService.update(id, dto);
    await this.auditService.record({
      module: 'catalog',
      action: 'product.update',
      entityType: 'product',
      entityId: product.id,
      summary: `Producto actualizado: ${product.name}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        categoryId: product.categoryId,
        active: product.active,
        published: product.published,
      },
    });
    return product;
  }

  @Patch(':id/activate')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Activar o desactivar producto' })
  @ApiEnvelopeResponse(ProductSummaryResponseDto, {
    description: 'Estado operativo del producto actualizado',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async activate(
    @Param('id', ParseIdPipe) id: number,
    @Body('active', ParseBoolPipe) active: boolean,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const product = await this.productsService.setActive(id, active);
    await this.auditService.record({
      module: 'catalog',
      action: 'product.activate',
      entityType: 'product',
      entityId: product.id,
      summary: `Producto ${active ? 'activado' : 'desactivado'}: ${product.name}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        categoryId: product.categoryId,
        active: product.active,
        published: product.published,
      },
    });
    return product;
  }

  @Patch(':id/publish')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Publicar o despublicar producto' })
  @ApiEnvelopeResponse(ProductSummaryResponseDto, {
    description: 'Visibilidad publica del producto actualizada',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async publish(
    @Param('id', ParseIdPipe) id: number,
    @Body('published', ParseBoolPipe) published: boolean,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const product = await this.productsService.setPublished(id, published);
    await this.auditService.record({
      module: 'catalog',
      action: 'product.publish',
      entityType: 'product',
      entityId: product.id,
      summary: `Producto ${published ? 'publicado' : 'retirado'}: ${product.name}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        categoryId: product.categoryId,
        active: product.active,
        published: product.published,
      },
    });
    return product;
  }
}
