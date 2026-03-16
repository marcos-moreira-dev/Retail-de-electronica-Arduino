import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import {
  clearAdminSessionCookie,
  writeAdminSessionCookie,
} from '../common/auth/auth-session-cookie.util';
import { AuthenticatedAdminUser } from '../common/auth/authenticated-user.types';
import { CurrentUser } from '../common/decorators/user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ApiEnvelopeResponse } from '../common/swagger/api-envelope.decorators';
import { ApiErrorResponses } from '../common/swagger/api-error.decorators';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import {
  CurrentUserResponseDto,
  LoginResponseDto,
  SessionRevocationResponseDto,
} from './dto/auth-response.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private resolveClientIp(request: Request) {
    const forwardedFor = request.headers['x-forwarded-for'];
    if (typeof forwardedFor === 'string' && forwardedFor.trim().length > 0) {
      return forwardedFor.split(',')[0].trim();
    }

    return request.ip;
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Autenticar usuario administrativo' })
  @ApiEnvelopeResponse(LoginResponseDto, {
    description: 'Sesion iniciada correctamente',
  })
  @ApiErrorResponses({
    badRequest: true,
    unauthorized: true,
    tooManyRequests: true,
  })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const session = await this.authService.login(dto, {
      ip: this.resolveClientIp(request),
    });

    writeAdminSessionCookie(response, session.accessToken);
    return session;
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Recuperar usuario autenticado actual' })
  @ApiEnvelopeResponse(CurrentUserResponseDto, {
    description: 'Perfil del usuario autenticado',
  })
  @ApiErrorResponses({ unauthorized: true, notFound: true })
  async me(@CurrentUser() user: AuthenticatedAdminUser) {
    return this.authService.getMe(user.id);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Revocar la sesion administrativa actual' })
  @ApiEnvelopeResponse(SessionRevocationResponseDto, {
    description: 'Sesion administrativa revocada',
  })
  @ApiErrorResponses({ unauthorized: true })
  async logout(
    @CurrentUser() user: AuthenticatedAdminUser,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.logout(user.id);
    clearAdminSessionCookie(response);
    return result;
  }
}
