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
import { UsersService } from '../application/users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@ApiTags('Users')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, forbidden: true })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiQuery({ name: 'q', required: false, description: 'Busqueda simple preferida' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'size', required: false, description: 'Tamano de pagina preferido' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'sort', required: false, description: 'id | name | username | active | createdAt' })
  @ApiQuery({ name: 'order', required: false, description: 'asc | desc' })
  @ApiOperation({ summary: 'Listar usuarios administrativos' })
  @ApiEnvelopeResponse(UserResponseDto, {
    description: 'Listado paginado de usuarios',
    paginated: true,
    totalKey: 'totalItems',
  })
  @ApiErrorResponses({ badRequest: true })
  async findAll(@Query() query: SearchPaginationSortQueryDto) {
    return this.usersService.findAll(
      {
        ...resolveListQueryParams(query),
        sort: query.sort,
        order: query.order,
      },
    );
  }

  @Post()
  @ApiOperation({ summary: 'Crear usuario administrativo' })
  @ApiEnvelopeResponse(UserResponseDto, {
    description: 'Usuario creado',
    status: 'created',
  })
  @ApiErrorResponses({ badRequest: true, conflict: true, notFound: true })
  async create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de usuario' })
  @ApiEnvelopeResponse(UserResponseDto, {
    description: 'Detalle de usuario',
  })
  @ApiErrorResponses({ notFound: true })
  async findOne(@Param('id', ParseIdPipe) id: number) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar usuario administrativo' })
  @ApiEnvelopeResponse(UserResponseDto, {
    description: 'Usuario actualizado',
  })
  @ApiErrorResponses({ badRequest: true, conflict: true, notFound: true })
  async update(@Param('id', ParseIdPipe) id: number, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @Patch(':id/activate')
  @ApiOperation({ summary: 'Activar o desactivar usuario' })
  @ApiEnvelopeResponse(UserResponseDto, {
    description: 'Estado operativo del usuario actualizado',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async activate(
    @Param('id', ParseIdPipe) id: number,
    @Body('active', ParseBoolPipe) active: boolean,
  ) {
    return this.usersService.setActive(id, active);
  }
}
