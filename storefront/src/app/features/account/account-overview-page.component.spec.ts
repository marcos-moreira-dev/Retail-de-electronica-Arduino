import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import {
  StorefrontCustomerAddress,
  StorefrontCustomerProfileResponse,
  StorefrontOrder,
  StorefrontOrderListResponse
} from '../../core/api/storefront-api.models';
import { StorefrontApiService } from '../../core/api/storefront-api.service';
import { StorefrontSessionService } from '../../core/auth/storefront-session.service';

import { AccountOverviewPageComponent } from './account-overview-page.component';

describe('AccountOverviewPageComponent', () => {
  let apiMock: {
    listAddresses: ReturnType<typeof vi.fn>;
    listOrders: ReturnType<typeof vi.fn>;
  };
  let sessionMock: {
    isAuthenticated: ReturnType<typeof vi.fn>;
    profile: ReturnType<typeof vi.fn>;
    refreshProfile: ReturnType<typeof vi.fn>;
    updateProfile: ReturnType<typeof vi.fn>;
  };

  function profileResponse(
    overrides: Partial<StorefrontCustomerProfileResponse> = {}
  ): StorefrontCustomerProfileResponse {
    return {
      account: {
        id: 22,
        provider: 'GOOGLE',
        email: 'cliente@example.com',
        emailVerified: true,
        avatarUrl: null
      },
      customer: {
        id: 30,
        fullName: 'Cliente Demo',
        email: 'cliente@example.com',
        phone: '0999999999',
        address: 'Quito'
      },
      checkoutDefaults: {
        contactPhone: '0999999999',
        contactEmail: 'cliente@example.com',
        shippingAddress: 'Quito',
        shippingReference: 'Casa azul',
        preferredAddressId: 10
      },
      ...overrides
    };
  }

  function addressResponse(overrides: Partial<StorefrontCustomerAddress> = {}): StorefrontCustomerAddress {
    return {
      id: 10,
      label: 'Casa',
      recipientName: 'Cliente Demo',
      phone: '0999999999',
      address: 'Quito Norte',
      reference: 'Puerta blanca',
      preferred: true,
      active: true,
      createdAt: '2026-03-01T10:00:00.000Z',
      updatedAt: '2026-03-01T10:00:00.000Z',
      ...overrides
    };
  }

  function orderResponse(overrides: Partial<StorefrontOrder> = {}): StorefrontOrder {
    return {
      id: 80,
      publicCode: 'WEB-000080',
      channel: 'WEB',
      status: 'CONFIRMADO',
      createdAt: '2026-03-08T10:00:00.000Z',
      checkoutPlacedAt: '2026-03-08T10:05:00.000Z',
      confirmedAt: '2026-03-08T10:06:00.000Z',
      packedAt: null,
      shippedAt: null,
      deliveredAt: null,
      cancelledAt: null,
      notes: null,
      customer: {
        id: 30,
        fullName: 'Cliente Demo',
        email: 'cliente@example.com',
        phone: '0999999999'
      },
      shipping: {
        type: 'ENVIO',
        status: 'PENDIENTE',
        address: 'Quito Norte',
        reference: 'Casa azul',
        contact: '0999999999',
        contactEmail: 'cliente@example.com',
        estimatedDelivery: {
          shippingType: 'ENVIO',
          label: '24 a 48 horas',
          minHours: 24,
          maxHours: 48
        }
      },
      items: [
        {
          skuId: 101,
          skuCode: 'UNO-LAB-B',
          productName: 'Starter UNO Lab',
          quantity: 2,
          estimatedPrice: '21.00',
          subtotal: '42.00'
        }
      ],
      totals: {
        subtotal: '42.00',
        shippingCost: '3.50',
        total: '45.50'
      },
      timeline: [],
      downloadUrl: '/download',
      pdfDownloadUrl: '/download.pdf',
      ...overrides
    };
  }

  function orderListResponse(
    overrides: Partial<StorefrontOrderListResponse> = {}
  ): StorefrontOrderListResponse {
    return {
      items: [orderResponse(), orderResponse({ id: 81, publicCode: 'WEB-000081', status: 'ENTREGADO' })],
      page: 1,
      limit: 6,
      totalItems: 2,
      totalPages: 1,
      ...overrides
    };
  }

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [AccountOverviewPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: StorefrontApiService,
          useValue: apiMock
        },
        {
          provide: StorefrontSessionService,
          useValue: sessionMock
        }
      ]
    }).compileComponents();

    return TestBed.createComponent(AccountOverviewPageComponent).componentInstance as any;
  }

  beforeEach(() => {
    apiMock = {
      listAddresses: vi.fn(),
      listOrders: vi.fn()
    };
    sessionMock = {
      isAuthenticated: vi.fn(() => true),
      profile: vi.fn(() => profileResponse()),
      refreshProfile: vi.fn(async () => profileResponse()),
      updateProfile: vi.fn()
    };
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('carga perfil, direcciones y ordenes recientes al iniciar', async () => {
    apiMock.listAddresses.mockReturnValue(of([addressResponse()]));
    apiMock.listOrders.mockReturnValue(of(orderListResponse()));
    const component = await createComponent();

    await component.ngOnInit();

    expect(component.draftFullName).toBe('Cliente Demo');
    expect(component.addresses).toHaveLength(1);
    expect(component.recentOrders).toHaveLength(2);
    expect(component.profileName).toBe('Cliente Demo');
    expect(component.defaultAddressLabel).toBe('Casa');
    expect(component.activeOrders).toBe(1);
    expect(component.totalSpent).toBe(91);
  });

  it('guarda el perfil con payload limpio y muestra confirmacion', async () => {
    apiMock.listAddresses.mockReturnValue(of([]));
    apiMock.listOrders.mockReturnValue(of(orderListResponse({ items: [] })));
    sessionMock.updateProfile.mockImplementation(async () => {
      const updatedProfile = profileResponse({
        customer: {
          id: 30,
          fullName: 'Cliente Editado',
          email: 'cliente@example.com',
          phone: '0888888888',
          address: 'Guayaquil'
        }
      });
      sessionMock.profile.mockReturnValue(updatedProfile);
      return updatedProfile;
    });
    const component = await createComponent();
    await component.ngOnInit();
    component.draftFullName = ' Cliente Editado ';
    component.draftPhone = ' 0888888888 ';
    component.draftAddress = ' Guayaquil ';

    await component.saveProfile();

    expect(sessionMock.updateProfile).toHaveBeenCalledWith({
      fullName: 'Cliente Editado',
      phone: '0888888888',
      address: 'Guayaquil'
    });
    expect(component.successMessage).toBe('Perfil actualizado.');
    expect(component.draftFullName).toBe('Cliente Editado');
    expect(component.draftAddress).toBe('Guayaquil');
  });

  it('muestra error legible cuando falla la carga inicial', async () => {
    apiMock.listAddresses.mockReturnValue(throwError(() => new Error('Cuenta no disponible')));
    apiMock.listOrders.mockReturnValue(of(orderListResponse()));
    const component = await createComponent();

    await component.ngOnInit();

    expect(component.errorMessage).toBe('Cuenta no disponible');
  });

  it('muestra error legible cuando falla el guardado de perfil', async () => {
    apiMock.listAddresses.mockReturnValue(of([]));
    apiMock.listOrders.mockReturnValue(of(orderListResponse({ items: [] })));
    sessionMock.updateProfile.mockRejectedValue(new Error('No se pudo persistir el perfil'));
    const component = await createComponent();
    await component.ngOnInit();

    await component.saveProfile();

    expect(component.successMessage).toBeNull();
    expect(component.errorMessage).toBe('No se pudo persistir el perfil');
  });
});
