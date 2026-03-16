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
import { CustomersService } from '../application/customers.service';
import { CustomerResponseDto } from './dto/customer-response.dto';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@ApiTags('Customers')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, forbidden: true })
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  @Roles(RoleName.ADMIN, RoleName.VENDEDOR, RoleName.BODEGA)
  @ApiQuery({ name: 'q', required: false, description: 'Busqueda simple preferida' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'size', required: false, description: 'Tamano de pagina preferido' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'sort', required: false, description: 'id | fullName | active | createdAt' })
  @ApiQuery({ name: 'order', required: false, description: 'asc | desc' })
  @ApiOperation({ summary: 'Listar clientes' })
  @ApiEnvelopeResponse(CustomerResponseDto, {
    description: 'Listado paginado de clientes',
    paginated: true,
    totalKey: 'totalItems',
  })
  @ApiErrorResponses({ badRequest: true })
  async findAll(@Query() query: SearchPaginationSortQueryDto) {
    return this.customersService.findAll(
      {
        ...resolveListQueryParams(query),
        sort: query.sort,
        order: query.order,
      },
    );
  }

  @Get(':id')
  @Roles(RoleName.ADMIN, RoleName.VENDEDOR, RoleName.BODEGA)
  @ApiOperation({ summary: 'Obtener detalle de cliente' })
  @ApiEnvelopeResponse(CustomerResponseDto, {
    description: 'Detalle de cliente',
  })
  @ApiErrorResponses({ notFound: true })
  async findOne(@Param('id', ParseIdPipe) id: number) {
    return this.customersService.findOne(id);
  }

  @Post()
  @Roles(RoleName.ADMIN, RoleName.VENDEDOR)
  @ApiOperation({ summary: 'Crear cliente' })
  @ApiEnvelopeResponse(CustomerResponseDto, {
    description: 'Cliente creado',
    status: 'created',
  })
  @ApiErrorResponses({ badRequest: true, conflict: true })
  async create(@Body() dto: CreateCustomerDto) {
    return this.customersService.create(dto);
  }

  @Patch(':id')
  @Roles(RoleName.ADMIN, RoleName.VENDEDOR)
  @ApiOperation({ summary: 'Actualizar cliente' })
  @ApiEnvelopeResponse(CustomerResponseDto, {
    description: 'Cliente actualizado',
  })
  @ApiErrorResponses({ badRequest: true, conflict: true, notFound: true })
  async update(@Param('id', ParseIdPipe) id: number, @Body() dto: UpdateCustomerDto) {
    return this.customersService.update(id, dto);
  }

  @Patch(':id/activate')
  @Roles(RoleName.ADMIN, RoleName.VENDEDOR)
  @ApiOperation({ summary: 'Activar o desactivar cliente' })
  @ApiEnvelopeResponse(CustomerResponseDto, {
    description: 'Estado operativo del cliente actualizado',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async activate(
    @Param('id', ParseIdPipe) id: number,
    @Body('active', ParseBoolPipe) active: boolean,
  ) {
    return this.customersService.setActive(id, active);
  }
}
