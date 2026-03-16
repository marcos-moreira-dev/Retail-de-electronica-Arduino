import { Injectable } from '@angular/core';

import {
  CreateStorefrontAddressPayload,
  StorefrontCustomerAddress,
  StorefrontCustomerProfileResponse,
  UpdateStorefrontAddressPayload,
  UpdateStorefrontProfilePayload
} from '../../core/api/storefront-api.models';

export type StorefrontProfileDraft = {
  fullName: string;
  phone: string;
  address: string;
};

export type StorefrontAddressDraft = {
  label: string;
  recipientName: string;
  phone: string;
  address: string;
  reference: string;
  preferred: boolean;
};

type AddressPayloadResult =
  | { ok: true; createPayload: CreateStorefrontAddressPayload; updatePayload: UpdateStorefrontAddressPayload & { preferred?: boolean } }
  | { ok: false; message: string };

@Injectable({ providedIn: 'root' })
/**
 * Reune las reglas de perfil y libreta del comprador para que las vistas de cuenta reutilicen la
 * misma normalizacion de datos, defaults de sesion y validaciones de direccion.
 */
export class StorefrontAccountFacade {
  createProfileDraft(profile: StorefrontCustomerProfileResponse | null): StorefrontProfileDraft {
    return {
      fullName: profile?.customer.fullName ?? '',
      phone: profile?.customer.phone ?? '',
      address: profile?.customer.address ?? ''
    };
  }

  buildProfilePayload(draft: StorefrontProfileDraft): UpdateStorefrontProfilePayload {
    return {
      fullName: this.optionalText(draft.fullName),
      phone: this.optionalText(draft.phone),
      address: this.optionalText(draft.address)
    };
  }

  profileName(profile: StorefrontCustomerProfileResponse | null): string {
    return profile?.customer.fullName || profile?.account.email || 'Cliente';
  }

  accountProvider(profile: StorefrontCustomerProfileResponse | null): string {
    return profile?.account.provider ?? 'GOOGLE';
  }

  accountEmail(profile: StorefrontCustomerProfileResponse | null): string {
    return profile?.account.email ?? 'Sin correo';
  }

  accountPhone(profile: StorefrontCustomerProfileResponse | null): string {
    return profile?.customer.phone ?? 'Sin telefono';
  }

  accountId(profile: StorefrontCustomerProfileResponse | null): number {
    return profile?.account.id ?? 0;
  }

  createAddressDraftFromProfile(profile: StorefrontCustomerProfileResponse | null): StorefrontAddressDraft {
    return {
      label: '',
      recipientName: profile?.customer.fullName ?? '',
      phone: profile?.customer.phone ?? '',
      address: profile?.customer.address ?? '',
      reference: profile?.checkoutDefaults.shippingReference ?? '',
      preferred: false
    };
  }

  createAddressDraftFromAddress(address: StorefrontCustomerAddress): StorefrontAddressDraft {
    return {
      label: address.label ?? '',
      recipientName: address.recipientName ?? '',
      phone: address.phone ?? '',
      address: address.address,
      reference: address.reference ?? '',
      preferred: address.preferred
    };
  }

  defaultAddressLabel(addresses: StorefrontCustomerAddress[]): string {
    const preferred = addresses.find((address) => address.preferred);
    return preferred?.label || 'Ninguna direccion preferida';
  }

  /**
   * Construye payloads de alta y edicion de direcciones desde un mismo borrador para que la vista
   * de cuenta no duplique normalizacion ni arriesgue divergencia entre create y update.
   */
  buildAddressPayload(draft: StorefrontAddressDraft): AddressPayloadResult {
    const address = draft.address.trim();
    if (!address) {
      return { ok: false, message: 'Ingresa una direccion antes de guardar.' };
    }

    const basePayload = {
      label: this.optionalText(draft.label),
      recipientName: this.optionalText(draft.recipientName),
      phone: this.optionalText(draft.phone),
      address,
      reference: this.optionalText(draft.reference),
      preferred: draft.preferred
    };

    return {
      ok: true,
      createPayload: basePayload,
      updatePayload: basePayload
    };
  }

  private optionalText(value: string): string | undefined {
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : undefined;
  }
}
