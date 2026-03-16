import { Body, Controller, Headers, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RoleName } from '@prisma/client';

import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { ParseIdPipe } from '../../../common/pipes/parse-id.pipe';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ApiEnvelopeResponse } from '../../../common/swagger/api-envelope.decorators';
import { ApiErrorResponses } from '../../../common/swagger/api-error.decorators';
import { ShippingService } from '../application/shipping.service';
import { CreateShippingDto } from './dto/create-shipping.dto';
import { ShippingDetailResponseDto } from './dto/shipping-response.dto';
import { UpdateShippingDto } from './dto/update-shipping.dto';

@ApiTags('Shipping')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, forbidden: true })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN, RoleName.VENDEDOR)
@Controller()
export class ShippingController {
  constructor(private readonly shippingService: ShippingService) {}

  @Post('orders/:orderId/shipping')
  @ApiOperation({ summary: 'Crear shipping para un pedido' })
  @ApiEnvelopeResponse(ShippingDetailResponseDto, {
    description: 'Shipping creado',
    status: 'created',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: false,
    description: 'Llave opcional para deduplicar reintentos de creacion de shipping.',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async createForOrder(
    @Param('orderId', ParseIdPipe) orderId: number,
    @Body() dto: CreateShippingDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.shippingService.createForOrder(orderId, dto, { idempotencyKey });
  }

  @Patch('orders/:orderId/shipping')
  @ApiOperation({ summary: 'Actualizar shipping de un pedido' })
  @ApiEnvelopeResponse(ShippingDetailResponseDto, {
    description: 'Shipping actualizado',
  })
  @ApiErrorResponses({ badRequest: true, notFound: true })
  async updateForOrder(
    @Param('orderId', ParseIdPipe) orderId: number,
    @Body() dto: UpdateShippingDto,
  ) {
    return this.shippingService.updateForOrder(orderId, dto);
  }
}
