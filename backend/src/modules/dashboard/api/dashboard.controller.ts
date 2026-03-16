import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';

import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ApiEnvelopeResponse } from '../../../common/swagger/api-envelope.decorators';
import { ApiErrorResponses } from '../../../common/swagger/api-error.decorators';
import { DashboardService } from '../application/dashboard.service';
import {
  DashboardAlertsQueryDto,
  DashboardCustomersOverviewQueryDto,
  DashboardDateRangeQueryDto,
  DashboardInventoryOverviewQueryDto,
} from './dto/dashboard-query.dto';
import {
  DashboardAlertsResponseDto,
  DashboardCustomersOverviewResponseDto,
  DashboardInventoryOverviewResponseDto,
  DashboardOrdersFunnelResponseDto,
  DashboardSalesSeriesResponseDto,
  DashboardSummaryResponseDto,
} from './dto/dashboard-response.dto';

@ApiTags('Dashboard')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, forbidden: true })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @ApiQuery({ name: 'from', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'to', required: false, description: 'YYYY-MM-DD' })
  @ApiOperation({ summary: 'KPIs globales del dashboard administrativo' })
  @ApiEnvelopeResponse(DashboardSummaryResponseDto, {
    description: 'Resumen ejecutivo del dashboard',
  })
  @ApiErrorResponses({ badRequest: true })
  async summary(@Query() query: DashboardDateRangeQueryDto) {
    return this.dashboardService.summary(query);
  }

  @Get('sales/series')
  @ApiQuery({ name: 'from', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'to', required: false, description: 'YYYY-MM-DD' })
  @ApiOperation({ summary: 'Serie temporal y distribuciones de ventas' })
  @ApiEnvelopeResponse(DashboardSalesSeriesResponseDto, {
    description: 'Serie temporal de ventas y estadistica descriptiva',
  })
  @ApiErrorResponses({ badRequest: true })
  async salesSeries(@Query() query: DashboardDateRangeQueryDto) {
    return this.dashboardService.salesSeries(query);
  }

  @Get('inventory/overview')
  @ApiQuery({ name: 'from', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'to', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({
    name: 'daysWithoutMovement',
    required: false,
    description: 'Threshold for stagnant SKU detection',
  })
  @ApiOperation({ summary: 'Panorama de inventario para dashboard admin' })
  @ApiEnvelopeResponse(DashboardInventoryOverviewResponseDto, {
    description: 'Resumen de inventario, inactividad y ajustes',
  })
  @ApiErrorResponses({ badRequest: true })
  async inventoryOverview(@Query() query: DashboardInventoryOverviewQueryDto) {
    return this.dashboardService.inventoryOverview(query);
  }

  @Get('orders/funnel')
  @ApiQuery({ name: 'from', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'to', required: false, description: 'YYYY-MM-DD' })
  @ApiOperation({ summary: 'Embudo operativo de pedidos' })
  @ApiEnvelopeResponse(DashboardOrdersFunnelResponseDto, {
    description: 'Distribuciones, conversion y tiempos de pedidos',
  })
  @ApiErrorResponses({ badRequest: true })
  async ordersFunnel(@Query() query: DashboardDateRangeQueryDto) {
    return this.dashboardService.ordersFunnel(query);
  }

  @Get('customers/overview')
  @ApiQuery({ name: 'from', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'to', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'limit', required: false, description: 'default 10' })
  @ApiOperation({ summary: 'Resumen estadistico de clientes' })
  @ApiEnvelopeResponse(DashboardCustomersOverviewResponseDto, {
    description: 'Analitica descriptiva de clientes',
  })
  @ApiErrorResponses({ badRequest: true })
  async customersOverview(@Query() query: DashboardCustomersOverviewQueryDto) {
    return this.dashboardService.customersOverview(query);
  }

  @Get('alerts')
  @ApiQuery({
    name: 'pendingOrderHours',
    required: false,
    description: 'Hours threshold for stalled orders',
  })
  @ApiQuery({
    name: 'pendingPurchaseDays',
    required: false,
    description: 'Days threshold for purchases pending reception',
  })
  @ApiQuery({
    name: 'lowStockMargin',
    required: false,
    description: 'Extra units above minStock to mark operational warning',
  })
  @ApiOperation({ summary: 'Centro de alertas operativas del dashboard' })
  @ApiEnvelopeResponse(DashboardAlertsResponseDto, {
    description: 'Alertas por stock, pedidos y compras',
  })
  @ApiErrorResponses({ badRequest: true })
  async alerts(@Query() query: DashboardAlertsQueryDto) {
    return this.dashboardService.alerts(query);
  }
}
