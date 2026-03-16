import { Body, Controller, Get, Patch, Post, Req, Res, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Request, Response } from 'express';

import {
  clearStorefrontSessionCookie,
  writeStorefrontSessionCookie,
} from '../../../common/auth/auth-session-cookie.util';
import { AuthenticatedStorefrontUser } from '../../../common/auth/authenticated-user.types';
import { ApiEnvelopeResponse } from '../../../common/swagger/api-envelope.decorators';
import { ApiErrorResponses } from '../../../common/swagger/api-error.decorators';
import { StorefrontCustomerAuthService } from '../application/storefront-customer-auth.service';
import { GoogleStorefrontLoginDto } from './dto/google-storefront-login.dto';
import {
  StorefrontCustomerProfileResponseDto,
  StorefrontSessionRevocationResponseDto,
  StorefrontCustomerSessionResponseDto,
} from './dto/storefront-auth-response.dto';
import { StorefrontCustomerJwtAuthGuard } from '../guards/storefront-customer-jwt-auth.guard';
import { UpdateStorefrontProfileDto } from './dto/update-storefront-profile.dto';

@ApiTags('Storefront Auth')
@Controller('storefront/auth')
export class StorefrontAuthController {
  constructor(
    private readonly storefrontCustomerAuthService: StorefrontCustomerAuthService,
  ) {}

  @Post('google')
  @ApiOperation({
    summary: 'Autenticar cliente comprador con Google y emitir JWT de storefront',
  })
  @ApiEnvelopeResponse(StorefrontCustomerSessionResponseDto, {
    description: 'Sesion cliente iniciada',
    status: 'created',
  })
  @ApiErrorResponses({
    badRequest: true,
    unauthorized: true,
  })
  async loginWithGoogle(
    @Body() dto: GoogleStorefrontLoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const session = await this.storefrontCustomerAuthService.loginWithGoogle(dto);
    writeStorefrontSessionCookie(response, session.accessToken);
    return session;
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(StorefrontCustomerJwtAuthGuard)
  @ApiOperation({ summary: 'Obtener sesion actual del comprador autenticado' })
  @ApiEnvelopeResponse(StorefrontCustomerProfileResponseDto, {
    description: 'Sesion cliente actual',
  })
  @ApiErrorResponses({ unauthorized: true })
  async getMe(@Req() request: Request & { user: AuthenticatedStorefrontUser }) {
    return this.storefrontCustomerAuthService.getMe(request.user.accountId);
  }

  @Patch('me')
  @ApiBearerAuth()
  @UseGuards(StorefrontCustomerJwtAuthGuard)
  @ApiOperation({
    summary: 'Actualizar perfil operativo del comprador para checkout y seguimiento',
  })
  @ApiEnvelopeResponse(StorefrontCustomerProfileResponseDto, {
    description: 'Perfil comprador actualizado',
  })
  @ApiErrorResponses({ badRequest: true, unauthorized: true })
  async updateMe(
    @Req() request: Request & { user: AuthenticatedStorefrontUser },
    @Body() dto: UpdateStorefrontProfileDto,
  ) {
    return this.storefrontCustomerAuthService.updateMe(
      request.user.accountId,
      dto,
    );
  }

  @Post('logout')
  @ApiBearerAuth()
  @UseGuards(StorefrontCustomerJwtAuthGuard)
  @ApiOperation({ summary: 'Revocar la sesion actual del comprador autenticado' })
  @ApiEnvelopeResponse(StorefrontSessionRevocationResponseDto, {
    description: 'Sesion cliente revocada',
  })
  @ApiErrorResponses({ unauthorized: true })
  async logout(
    @Req() request: Request & { user: AuthenticatedStorefrontUser },
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.storefrontCustomerAuthService.logout(request.user.accountId);
    clearStorefrontSessionCookie(response);
    return result;
  }
}
