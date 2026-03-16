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
import { SearchPaginationSortQueryDto } from '../../../common/dto/query/search-pagination-sort-query.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { ParseIdPipe } from '../../../common/pipes/parse-id.pipe';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ApiEnvelopeResponse } from '../../../common/swagger/api-envelope.decorators';
import { ApiErrorResponses } from '../../../common/swagger/api-error.decorators';
import { resolveListQueryParams } from '../../../common/utils/list-query';
import { resolveRequestId } from '../../../common/utils/request-context';
import { AuditService } from '../../audit/application/audit.service';
import { CategoriesService } from '../application/categories.service';
import { CategoryResponseDto } from './dto/categories/category-response.dto';
import { CreateCategoryDto } from './dto/categories/create-category.dto';
import { UpdateCategoryDto } from './dto/categories/update-category.dto';

@ApiTags('Categories')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, forbidden: true })
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('categories')
export class CategoriesController {
  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly auditService: AuditService,
  ) {}

  @Get()
  @Roles(RoleName.ADMIN, RoleName.VENDEDOR, RoleName.BODEGA)
  @ApiQuery({ name: 'q', required: false, description: 'Busqueda simple preferida' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'size', required: false, description: 'Tamano de pagina preferido' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'sort', required: false, description: 'id | name | active | published | createdAt' })
  @ApiQuery({ name: 'order', required: false, description: 'asc | desc' })
  @ApiOperation({ summary: 'Listar categorias administrativas' })
  @ApiEnvelopeResponse(CategoryResponseDto, {
    description: 'Listado paginado de categorias',
    paginated: true,
    totalKey: 'totalItems',
  })
  @ApiErrorResponses({ badRequest: true })
  async findAll(@Query() query: SearchPaginationSortQueryDto) {
    return this.categoriesService.findAll(
      {
        ...resolveListQueryParams(query),
        sort: query.sort,
        order: query.order,
      },
    );
  }

  @Get(':id')
  @Roles(RoleName.ADMIN, RoleName.VENDEDOR, RoleName.BODEGA)
  @ApiOperation({ summary: 'Obtener detalle de categoria' })
  @ApiEnvelopeResponse(CategoryResponseDto, {
    description: 'Detalle de la categoria',
  })
  @ApiErrorResponses({ notFound: true })
  async findOne(@Param('id', ParseIdPipe) id: number) {
    return this.categoriesService.findOne(id);
  }

  @Post()
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Crear categoria' })
  @ApiEnvelopeResponse(CategoryResponseDto, {
    description: 'Categoria creada',
    status: 'created',
  })
  @ApiErrorResponses({ badRequest: true, conflict: true })
  async create(
    @Body() dto: CreateCategoryDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const category = await this.categoriesService.create(dto);
    await this.auditService.record({
      module: 'catalog',
      action: 'category.create',
      entityType: 'category',
      entityId: category.id,
      summary: `Categoria creada: ${category.name}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        published: category.published,
        active: category.active,
      },
    });
    return category;
  }

  @Patch(':id')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Actualizar categoria' })
  @ApiEnvelopeResponse(CategoryResponseDto, {
    description: 'Categoria actualizada',
  })
  @ApiErrorResponses({ badRequest: true, conflict: true, notFound: true })
  async update(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateCategoryDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const category = await this.categoriesService.update(id, dto);
    await this.auditService.record({
      module: 'catalog',
      action: 'category.update',
      entityType: 'category',
      entityId: category.id,
      summary: `Categoria actualizada: ${category.name}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        published: category.published,
        active: category.active,
      },
    });
    return category;
  }

  @Patch(':id/activate')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Activar o desactivar categoria' })
  @ApiEnvelopeResponse(CategoryResponseDto, {
    description: 'Estado operativo de la categoria actualizado',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async activate(
    @Param('id', ParseIdPipe) id: number,
    @Body('active', ParseBoolPipe) active: boolean,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const category = await this.categoriesService.setActive(id, active);
    await this.auditService.record({
      module: 'catalog',
      action: 'category.activate',
      entityType: 'category',
      entityId: category.id,
      summary: `Categoria ${active ? 'activada' : 'desactivada'}: ${category.name}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        active: category.active,
        published: category.published,
      },
    });
    return category;
  }

  @Patch(':id/publish')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: 'Publicar o despublicar categoria' })
  @ApiEnvelopeResponse(CategoryResponseDto, {
    description: 'Visibilidad publica de la categoria actualizada',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async publish(
    @Param('id', ParseIdPipe) id: number,
    @Body('published', ParseBoolPipe) published: boolean,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
  ) {
    const category = await this.categoriesService.setPublished(id, published);
    await this.auditService.record({
      module: 'catalog',
      action: 'category.publish',
      entityType: 'category',
      entityId: category.id,
      summary: `Categoria ${published ? 'publicada' : 'retirada'}: ${category.name}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        active: category.active,
        published: category.published,
      },
    });
    return category;
  }
}
