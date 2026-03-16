import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';

import { AuthenticatedStorefrontUser } from '../../../common/auth/authenticated-user.types';
import { ParseIdPipe } from '../../../common/pipes/parse-id.pipe';
import { ApiEnvelopeResponse } from '../../../common/swagger/api-envelope.decorators';
import { ApiErrorResponses } from '../../../common/swagger/api-error.decorators';
import { StorefrontAddressesService } from '../application/storefront-addresses.service';
import { CreateStorefrontAddressDto } from './dto/create-storefront-address.dto';
import { StorefrontCustomerAddressResponseDto } from './dto/storefront-address-response.dto';
import { UpdateStorefrontAddressDto } from './dto/update-storefront-address.dto';
import { StorefrontCustomerJwtAuthGuard } from '../guards/storefront-customer-jwt-auth.guard';

@ApiTags('Storefront Addresses')
@ApiBearerAuth()
@ApiErrorResponses({ badRequest: true, unauthorized: true, notFound: true })
@UseGuards(StorefrontCustomerJwtAuthGuard)
@Controller('storefront/addresses')
export class StorefrontAddressesController {
  constructor(
    private readonly storefrontAddressesService: StorefrontAddressesService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listar direcciones activas del comprador autenticado' })
  @ApiEnvelopeResponse(StorefrontCustomerAddressResponseDto, {
    description: 'Libreta de direcciones del comprador',
    isArray: true,
  })
  async listMyAddresses(@Req() request: Request & { user: AuthenticatedStorefrontUser }) {
    return this.storefrontAddressesService.listMyAddresses(request.user.accountId);
  }

  @Post()
  @ApiOperation({ summary: 'Registrar una nueva direccion del comprador' })
  @ApiEnvelopeResponse(StorefrontCustomerAddressResponseDto, {
    description: 'Direccion del comprador creada',
    status: 'created',
  })
  async createMyAddress(
    @Req() request: Request & { user: AuthenticatedStorefrontUser },
    @Body() dto: CreateStorefrontAddressDto,
  ) {
    return this.storefrontAddressesService.createMyAddress(
      request.user.accountId,
      dto,
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar una direccion del comprador' })
  @ApiEnvelopeResponse(StorefrontCustomerAddressResponseDto, {
    description: 'Direccion del comprador actualizada',
  })
  async updateMyAddress(
    @Req() request: Request & { user: AuthenticatedStorefrontUser },
    @Param('id', ParseIdPipe) addressId: number,
    @Body() dto: UpdateStorefrontAddressDto,
  ) {
    return this.storefrontAddressesService.updateMyAddress(
      request.user.accountId,
      addressId,
      dto,
    );
  }

  @Patch(':id/preferred')
  @ApiOperation({ summary: 'Marcar direccion preferida del comprador' })
  @ApiEnvelopeResponse(StorefrontCustomerAddressResponseDto, {
    description: 'Direccion preferida actualizada',
  })
  async setPreferredAddress(
    @Req() request: Request & { user: AuthenticatedStorefrontUser },
    @Param('id', ParseIdPipe) addressId: number,
  ) {
    return this.storefrontAddressesService.setPreferredAddress(
      request.user.accountId,
      addressId,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Desactivar una direccion del comprador' })
  @ApiEnvelopeResponse(StorefrontCustomerAddressResponseDto, {
    description: 'Direccion del comprador desactivada',
  })
  async deleteMyAddress(
    @Req() request: Request & { user: AuthenticatedStorefrontUser },
    @Param('id', ParseIdPipe) addressId: number,
  ) {
    return this.storefrontAddressesService.deleteMyAddress(
      request.user.accountId,
      addressId,
    );
  }
}
