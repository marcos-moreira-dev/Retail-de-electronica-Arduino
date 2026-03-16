import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';

import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ApiEnvelopeResponse } from '../../../common/swagger/api-envelope.decorators';
import { ApiErrorResponses } from '../../../common/swagger/api-error.decorators';
import { ReportsService } from '../application/reports.service';
import {
  LowStockReportQueryDto,
  PendingOrdersReportQueryDto,
  SalesDateRangeQueryDto,
  TopCustomersReportQueryDto,
  TopProductsReportQueryDto,
} from './dto/report-query.dto';
import {
  ReportLowStockResponseDto,
  ReportPendingOrdersResponseDto,
  ReportSalesDailyResponseDto,
  ReportSalesSummaryResponseDto,
  ReportTopCustomersResponseDto,
  ReportTopProductsResponseDto,
} from './dto/report-response.dto';

@ApiTags('Reports')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, forbidden: true })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('sales/daily')
  @ApiQuery({ name: 'from', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'to', required: false, description: 'YYYY-MM-DD' })
  @ApiOperation({ summary: 'Reporte diario de ventas' })
  @ApiEnvelopeResponse(ReportSalesDailyResponseDto, {
    description: 'Ventas agregadas por dia',
  })
  @ApiErrorResponses({ badRequest: true })
  async salesDaily(@Query() query: SalesDateRangeQueryDto) {
    return this.reportsService.salesDaily(query);
  }

  @Get('sales/summary')
  @ApiQuery({ name: 'from', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'to', required: false, description: 'YYYY-MM-DD' })
  @ApiOperation({ summary: 'Resumen detallado de ventas' })
  @ApiEnvelopeResponse(ReportSalesSummaryResponseDto, {
    description: 'Ventas detalladas con items, montos y balance',
  })
  @ApiErrorResponses({ badRequest: true })
  async salesSummary(@Query() query: SalesDateRangeQueryDto) {
    return this.reportsService.salesSummary(query);
  }

  @Get('sales/top-products')
  @ApiQuery({ name: 'from', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'to', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'limit', required: false, description: 'default 10' })
  @ApiQuery({
    name: 'mode',
    required: false,
    description: 'units | money (default units)',
  })
  @ApiOperation({ summary: 'Top productos vendidos' })
  @ApiEnvelopeResponse(ReportTopProductsResponseDto, {
    description: 'Ranking de productos por unidades o dinero',
  })
  @ApiErrorResponses({ badRequest: true })
  async topProducts(@Query() query: TopProductsReportQueryDto) {
    return this.reportsService.topProducts(query);
  }

  @Get('inventory/low-stock')
  @ApiQuery({ name: 'threshold', required: false, description: 'optional override' })
  @ApiOperation({ summary: 'Reporte de bajo stock' })
  @ApiEnvelopeResponse(ReportLowStockResponseDto, {
    description: 'SKUs por debajo del umbral operativo',
  })
  @ApiErrorResponses({ badRequest: true })
  async lowStock(@Query() query: LowStockReportQueryDto) {
    return this.reportsService.lowStock(query);
  }

  @Get('customers/top')
  @ApiQuery({ name: 'from', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'to', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'limit', required: false, description: 'default 10' })
  @ApiOperation({ summary: 'Top clientes por gasto' })
  @ApiEnvelopeResponse(ReportTopCustomersResponseDto, {
    description: 'Ranking de clientes por dinero gastado',
  })
  @ApiErrorResponses({ badRequest: true })
  async topCustomers(@Query() query: TopCustomersReportQueryDto) {
    return this.reportsService.topCustomers(query);
  }

  @Get('orders/pending')
  @ApiQuery({
    name: 'channel',
    required: false,
    description: 'WHATSAPP | MOSTRADOR (default WHATSAPP)',
  })
  @ApiOperation({ summary: 'Pedidos pendientes por canal' })
  @ApiEnvelopeResponse(ReportPendingOrdersResponseDto, {
    description: 'Pedidos pendientes con detalle operativo',
  })
  @ApiErrorResponses({ badRequest: true })
  async pendingOrders(@Query() query: PendingOrdersReportQueryDto) {
    return this.reportsService.pendingOrders(query);
  }
}
