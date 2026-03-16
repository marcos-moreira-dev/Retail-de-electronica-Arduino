import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';

export type VerifiedGoogleStorefrontProfile = {
  subject: string;
  email: string;
  emailVerified: boolean;
  name: string;
  avatarUrl: string | null;
};

@Injectable()
export class StorefrontGoogleIdentityService {
  private readonly client = new OAuth2Client();

  constructor(private readonly configService: ConfigService) {}

  async verifyIdToken(idToken: string): Promise<VerifiedGoogleStorefrontProfile> {
    const audience =
      this.configService.get<string>('customerAuth.googleClientId') || '';

    if (!audience) {
      throw new ServiceUnavailableException(
        'El acceso con Google no esta disponible en este momento.',
      );
    }

    try {
      const ticket = await this.client.verifyIdToken({
        idToken,
        audience,
      });
      const payload = ticket.getPayload();

      if (!payload?.sub || !payload.email) {
        throw new UnauthorizedException('No pudimos validar tu acceso con Google.');
      }

      if (!payload.email_verified) {
        throw new UnauthorizedException(
          'Tu cuenta de Google debe tener un correo verificado para continuar.',
        );
      }

      return {
        subject: payload.sub,
        email: payload.email.trim().toLowerCase(),
        emailVerified: Boolean(payload.email_verified),
        name: payload.name?.trim() || payload.email.trim(),
        avatarUrl: payload.picture?.trim() || null,
      };
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }

      if (error instanceof UnauthorizedException) {
        throw error;
      }

      throw new UnauthorizedException('No pudimos confirmar tu acceso con Google.');
    }
  }
}
