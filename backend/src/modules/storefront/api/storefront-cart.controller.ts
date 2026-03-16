import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';

import { AuthenticatedStorefrontUser } from '../../../common/auth/authenticated-user.types';
import { ParseIdPipe } from '../../../common/pipes/parse-id.pipe';
import { ApiEnvelopeResponse } from '../../../common/swagger/api-envelope.decorators';
import { ApiErrorResponses } from '../../../common/swagger/api-error.decorators';
import { StorefrontCartService } from '../application/storefront-cart.service';
import { SetStorefrontCartItemDto } from './dto/set-storefront-cart-item.dto';
import { StorefrontCartResponseDto } from './dto/storefront-cart-response.dto';
import { StorefrontCustomerJwtAuthGuard } from '../guards/storefront-customer-jwt-auth.guard';

@ApiTags('Storefront Cart')
@ApiBearerAuth()
@ApiErrorResponses({ unauthorized: true, badRequest: true, notFound: true })
@UseGuards(StorefrontCustomerJwtAuthGuard)
@Controller('storefront/cart')
export class StorefrontCartController {
  constructor(private readonly storefrontCartService: StorefrontCartService) {}

  @Get()
  @ApiOperation({ summary: 'Obtener carrito persistido del comprador autenticado' })
  @ApiEnvelopeResponse(StorefrontCartResponseDto, {
    description: 'Carrito actual del cliente',
  })
  async getMyCart(@Req() request: Request & { user: AuthenticatedStorefrontUser }) {
    return this.storefrontCartService.getMyCart(request.user.accountId);
  }

  @Put('items')
  @ApiOperation({ summary: 'Agregar o actualizar item del carrito' })
  @ApiEnvelopeResponse(StorefrontCartResponseDto, {
    description: 'Carrito actualizado',
  })
  async setItem(
    @Req() request: Request & { user: AuthenticatedStorefrontUser },
    @Body() dto: SetStorefrontCartItemDto,
  ) {
    return this.storefrontCartService.setItem(request.user.accountId, dto);
  }

  @Delete('items/:skuId')
  @ApiOperation({ summary: 'Eliminar item del carrito por SKU' })
  @ApiEnvelopeResponse(StorefrontCartResponseDto, {
    description: 'Carrito actualizado',
  })
  async removeItem(
    @Req() request: Request & { user: AuthenticatedStorefrontUser },
    @Param('skuId', ParseIdPipe) skuId: number,
  ) {
    return this.storefrontCartService.removeItem(request.user.accountId, skuId);
  }

  @Delete()
  @ApiOperation({ summary: 'Vaciar carrito completo' })
  @ApiEnvelopeResponse(StorefrontCartResponseDto, {
    description: 'Carrito vacio',
  })
  async clear(@Req() request: Request & { user: AuthenticatedStorefrontUser }) {
    return this.storefrontCartService.clear(request.user.accountId);
  }
}
