import {
  Body,
  Controller,
  Get,
  Param,
  ParseBoolPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';

import { Roles } from '../../../common/decorators/roles.decorator';
import { SearchPaginationSortQueryDto } from '../../../common/dto/query/search-pagination-sort-query.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { ParseIdPipe } from '../../../common/pipes/parse-id.pipe';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ApiEnvelopeResponse } from '../../../common/swagger/api-envelope.decorators';
import { ApiErrorResponses } from '../../../common/swagger/api-error.decorators';
import { resolveListQueryParams } from '../../../common/utils/list-query';
import { SuppliersService } from '../application/suppliers.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { SupplierResponseDto } from './dto/supplier-response.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';

@ApiTags('Suppliers')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, forbidden: true })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN, RoleName.BODEGA)
@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Get()
  @ApiQuery({ name: 'q', required: false, description: 'Busqueda simple preferida' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'size', required: false, description: 'Tamano de pagina preferido' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'sort', required: false, description: 'id | name | active | createdAt' })
  @ApiQuery({ name: 'order', required: false, description: 'asc | desc' })
  @ApiOperation({ summary: 'Listar proveedores' })
  @ApiEnvelopeResponse(SupplierResponseDto, {
    description: 'Listado paginado de proveedores',
    paginated: true,
    totalKey: 'totalItems',
  })
  @ApiErrorResponses({ badRequest: true })
  async findAll(@Query() query: SearchPaginationSortQueryDto) {
    return this.suppliersService.findAll(
      {
        ...resolveListQueryParams(query),
        sort: query.sort,
        order: query.order,
      },
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de proveedor' })
  @ApiEnvelopeResponse(SupplierResponseDto, {
    description: 'Detalle de proveedor',
  })
  @ApiErrorResponses({ notFound: true })
  async findOne(@Param('id', ParseIdPipe) id: number) {
    return this.suppliersService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Crear proveedor' })
  @ApiEnvelopeResponse(SupplierResponseDto, {
    description: 'Proveedor creado',
    status: 'created',
  })
  @ApiErrorResponses({ badRequest: true, conflict: true })
  async create(@Body() dto: CreateSupplierDto) {
    return this.suppliersService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar proveedor' })
  @ApiEnvelopeResponse(SupplierResponseDto, {
    description: 'Proveedor actualizado',
  })
  @ApiErrorResponses({ badRequest: true, conflict: true, notFound: true })
  async update(@Param('id', ParseIdPipe) id: number, @Body() dto: UpdateSupplierDto) {
    return this.suppliersService.update(id, dto);
  }

  @Patch(':id/activate')
  @ApiOperation({ summary: 'Activar o desactivar proveedor' })
  @ApiEnvelopeResponse(SupplierResponseDto, {
    description: 'Estado operativo del proveedor actualizado',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async activate(
    @Param('id', ParseIdPipe) id: number,
    @Body('active', ParseBoolPipe) active: boolean,
  ) {
    return this.suppliersService.setActive(id, active);
  }
}
