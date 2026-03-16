import {
  Body,
  Controller,
  Get,
  Headers,
  Header,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';

import { AuthenticatedStorefrontUser } from '../../../common/auth/authenticated-user.types';
import { SearchPaginationSortQueryDto } from '../../../common/dto/query/search-pagination-sort-query.dto';
import { ApiEnvelopeResponse } from '../../../common/swagger/api-envelope.decorators';
import { ApiErrorResponses } from '../../../common/swagger/api-error.decorators';
import { resolveListQueryParams } from '../../../common/utils/list-query';
import { StorefrontOrderService } from '../application/storefront-order.service';
import { CreateStorefrontOrderDto } from './dto/create-storefront-order.dto';
import {
  StorefrontOrderResponseDto,
  StorefrontOrderTrackingResponseDto,
} from './dto/storefront-order-response.dto';
import { StorefrontCustomerJwtAuthGuard } from '../guards/storefront-customer-jwt-auth.guard';

@ApiTags('Storefront Orders')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, badRequest: true, notFound: true })
@UseGuards(StorefrontCustomerJwtAuthGuard)
@Controller('storefront/orders')
export class StorefrontOrdersController {
  constructor(private readonly storefrontOrderService: StorefrontOrderService) {}

  @Post('checkout')
  @ApiOperation({
    summary: 'Convertir carrito del comprador en una orden web persistida',
  })
  @ApiEnvelopeResponse(StorefrontOrderResponseDto, {
    description: 'Orden web creada desde el carrito',
    status: 'created',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description:
      'Llave de idempotencia opcional para evitar ordenes duplicadas cuando el comprador reintenta el checkout.',
  })
  async checkout(
    @Req() request: Request & { user: AuthenticatedStorefrontUser },
    @Body() dto: CreateStorefrontOrderDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.storefrontOrderService.checkout(request.user.accountId, dto, {
      idempotencyKey,
    });
  }

  @Get()
  @ApiOperation({ summary: 'Listar ordenes web del comprador autenticado' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'size', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiEnvelopeResponse(StorefrontOrderResponseDto, {
    description: 'Listado paginado de ordenes web del cliente',
    paginated: true,
    totalKey: 'totalItems',
  })
  async listMyOrders(
    @Req() request: Request & { user: AuthenticatedStorefrontUser },
    @Query() query: SearchPaginationSortQueryDto,
  ) {
    const params = resolveListQueryParams(query);
    return this.storefrontOrderService.listMyOrders(request.user.accountId, {
      page: params.page,
      limit: params.limit,
    });
  }

  @Get(':publicCode/tracking')
  @ApiOperation({ summary: 'Obtener seguimiento resumido de la orden web' })
  @ApiEnvelopeResponse(StorefrontOrderTrackingResponseDto, {
    description: 'Tracking de la orden web del comprador',
  })
  async getMyOrderTracking(
    @Req() request: Request & { user: AuthenticatedStorefrontUser },
    @Param('publicCode') publicCode: string,
  ) {
    return this.storefrontOrderService.getMyOrderTracking(
      request.user.accountId,
      publicCode,
    );
  }

  @Get(':publicCode/download')
  @ApiOperation({ summary: 'Descargar orden web en HTML' })
  @Header('Content-Type', 'text/html; charset=utf-8')
  async downloadHtml(
    @Req() request: Request & { user: AuthenticatedStorefrontUser },
    @Param('publicCode') publicCode: string,
    @Res() response: Response,
  ) {
    const document = await this.storefrontOrderService.getMyOrderDownload(
      request.user.accountId,
      publicCode,
      'html',
    );
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${document.fileName}"`,
    );
    response.send(document.content);
  }

  @Get(':publicCode/download.pdf')
  @ApiOperation({ summary: 'Descargar orden web en PDF' })
  @Header('Content-Type', 'application/pdf')
  async downloadPdf(
    @Req() request: Request & { user: AuthenticatedStorefrontUser },
    @Param('publicCode') publicCode: string,
    @Res() response: Response,
  ) {
    const document = await this.storefrontOrderService.getMyOrderDownload(
      request.user.accountId,
      publicCode,
      'pdf',
    );
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${document.fileName}"`,
    );
    response.send(document.content);
  }

  @Get(':publicCode')
  @ApiOperation({ summary: 'Obtener detalle de orden web del comprador' })
  @ApiEnvelopeResponse(StorefrontOrderResponseDto, {
    description: 'Detalle de orden web',
  })
  async getMyOrder(
    @Req() request: Request & { user: AuthenticatedStorefrontUser },
    @Param('publicCode') publicCode: string,
  ) {
    return this.storefrontOrderService.getMyOrder(
      request.user.accountId,
      publicCode,
    );
  }
}
