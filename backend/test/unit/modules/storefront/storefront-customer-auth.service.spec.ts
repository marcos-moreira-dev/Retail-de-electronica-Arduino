import { ServiceUnavailableException } from '@nestjs/common';

import { StorefrontCustomerAuthService } from '../../../../src/modules/storefront/application/storefront-customer-auth.service';

describe('StorefrontCustomerAuthService', () => {
  const jwtService = {
    signAsync: jest.fn(),
  };
  const googleIdentityService = {
    verifyIdToken: jest.fn(),
  };
  const repository = {
    loginWithGoogleProfile: jest.fn(),
    findActiveAccountById: jest.fn(),
    updateCustomerProfile: jest.fn(),
    revokeSession: jest.fn(),
  };

  let service: StorefrontCustomerAuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new StorefrontCustomerAuthService(
      jwtService as any,
      googleIdentityService as any,
      repository as any,
    );
  });

  it('creates storefront customer session from Google token', async () => {
    googleIdentityService.verifyIdToken.mockResolvedValue({
      subject: 'google-sub-1',
      email: 'marcos@example.com',
      emailVerified: true,
      name: 'Marcos Moreira',
      avatarUrl: 'https://example.com/avatar.png',
    });
    repository.loginWithGoogleProfile.mockResolvedValue({
      id: 4,
      customerId: 10,
      sessionVersion: 2,
      provider: 'GOOGLE',
      email: 'marcos@example.com',
      emailVerified: true,
      avatarUrl: 'https://example.com/avatar.png',
      customer: {
        id: 10,
        fullName: 'Marcos Moreira',
        email: 'marcos@example.com',
        phone: null,
        address: null,
      },
    });
    jwtService.signAsync.mockResolvedValue('storefront.jwt.token');

    const result = await service.loginWithGoogle({
      idToken: 'google-id-token-demo',
    });

    expect(googleIdentityService.verifyIdToken).toHaveBeenCalledWith(
      'google-id-token-demo',
    );
    expect(jwtService.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: 4,
        customerId: 10,
        tokenType: 'storefront-customer',
        sessionVersion: 2,
      }),
    );
    expect(result).toMatchObject({
      accessToken: 'storefront.jwt.token',
      account: {
        id: 4,
        provider: 'GOOGLE',
      },
      customer: {
        id: 10,
        fullName: 'Marcos Moreira',
      },
      checkoutDefaults: {
        contactEmail: 'marcos@example.com',
      },
    });
  });

  it('updates profile and exposes checkout defaults for ecommerce client', async () => {
    repository.updateCustomerProfile.mockResolvedValue({
      id: 4,
      customerId: 10,
      provider: 'GOOGLE',
      email: 'marcos@example.com',
      emailVerified: true,
      avatarUrl: null,
      customer: {
        id: 10,
        fullName: 'Marcos Moreira Dev',
        email: 'marcos@example.com',
        phone: '0999999999',
        address: 'Guayaquil, Alborada etapa 3',
        addresses: [
          {
            id: 100,
            phone: '0988888888',
            address: 'Guayaquil, Kennedy Norte',
            reference: 'Edificio azul',
            preferred: true,
          },
        ],
      },
    });

    const result = await service.updateMe(4, {
      fullName: '  Marcos Moreira Dev  ',
      phone: '0999999999',
      address: 'Guayaquil, Alborada etapa 3',
    });

    expect(repository.updateCustomerProfile).toHaveBeenCalledWith(4, {
      fullName: 'Marcos Moreira Dev',
      phone: '0999999999',
      address: 'Guayaquil, Alborada etapa 3',
    });
    expect(result).toMatchObject({
      customer: {
        fullName: 'Marcos Moreira Dev',
        phone: '0999999999',
      },
      checkoutDefaults: {
        contactPhone: '0988888888',
        contactEmail: 'marcos@example.com',
        shippingAddress: 'Guayaquil, Kennedy Norte',
        shippingReference: 'Edificio azul',
        preferredAddressId: 100,
      },
    });
  });

  it('propagates configuration errors from Google auth service', async () => {
    googleIdentityService.verifyIdToken.mockRejectedValue(
      new ServiceUnavailableException('El acceso con Google no esta disponible en este momento.'),
    );

    await expect(
      service.loginWithGoogle({ idToken: 'bad-token' }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('revokes the storefront customer session by bumping the session version', async () => {
    repository.revokeSession.mockResolvedValue({ count: 1 });

    const result = await service.logout(4);

    expect(repository.revokeSession).toHaveBeenCalledWith(4);
    expect(result).toEqual({ revoked: true });
  });
});
