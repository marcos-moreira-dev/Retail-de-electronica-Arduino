import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';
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
import { ReturnsService } from '../application/returns.service';
import { CreateReturnDto } from './dto/create-return.dto';
import { ReturnListQueryDto } from './dto/return-list-query.dto';
import {
  ReturnDetailResponseDto,
  ReturnListResponseDto,
} from './dto/return-response.dto';

@ApiTags('Returns')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, forbidden: true })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN, RoleName.VENDEDOR)
@Controller()
export class ReturnsController {
  constructor(
    private readonly returnsService: ReturnsService,
    private readonly auditService: AuditService,
  ) {}

  @Post('sales/:saleId/returns')
  @ApiOperation({ summary: 'Registrar devolucion para una venta' })
  @ApiEnvelopeResponse(ReturnDetailResponseDto, {
    description: 'Devolucion creada',
    status: 'created',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description: 'Llave opcional para evitar devoluciones duplicadas por reintentos del backoffice.',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async createForSale(
    @Param('saleId', ParseIdPipe) saleId: number,
    @Body() dto: CreateReturnDto,
    @CurrentUser() user: AuthenticatedAdminUser,
    @Req() request: Request,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    const productReturn = await this.returnsService.createForSale(
      saleId,
      {
        ...dto,
        createdById: user.id,
      },
      { idempotencyKey },
    );
    if (!productReturn) {
      throw new Error('Return creation did not return data');
    }
    await this.auditService.record({
      module: 'returns',
      action: 'return.create',
      entityType: 'return',
      entityId: productReturn.id,
      summary: `Devolucion registrada #${productReturn.id} para venta ${saleId}`,
      requestId: resolveRequestId(request),
      userId: user.id,
      metadata: {
        saleId,
        reasonCode: productReturn.reasonCode ?? dto.reasonCode ?? null,
        itemCount: productReturn.items?.length ?? dto.items.length,
      },
    });
    return productReturn;
  }

  @Get('sales/:saleId/returns')
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'size', required: false, description: 'Tamano de pagina preferido' })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'sort', required: false, description: 'id | createdAt | reasonCode | createdById' })
  @ApiQuery({ name: 'order', required: false, description: 'asc | desc' })
  @ApiOperation({ summary: 'Listar devoluciones por venta' })
  @ApiEnvelopeResponse(ReturnListResponseDto, {
    description: 'Listado paginado de devoluciones',
    paginated: true,
  })
  @ApiErrorResponses({ badRequest: true })
  async listForSale(
    @Param('saleId', ParseIdPipe) saleId: number,
    @Query() query: ReturnListQueryDto,
  ) {
    const pagination = resolveListQueryParams(query);

    return this.returnsService.findBySale(saleId, {
      page: pagination.page,
      limit: pagination.limit,
      sort: query.sort,
      order: query.order,
    });
  }

  @Get('returns/:id')
  @ApiOperation({ summary: 'Obtener detalle de devolucion' })
  @ApiEnvelopeResponse(ReturnDetailResponseDto, {
    description: 'Detalle completo de la devolucion',
  })
  @ApiErrorResponses({ notFound: true })
  async findOne(@Param('id', ParseIdPipe) id: number) {
    return this.returnsService.findOne(id);
  }
}
