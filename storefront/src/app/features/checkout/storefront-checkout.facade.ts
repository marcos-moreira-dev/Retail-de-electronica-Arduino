import { Injectable } from '@angular/core';

import {
  CreateStorefrontOrderPayload,
  ShippingType,
  SimulateCheckoutPayload,
  StorefrontCartItem,
  StorefrontCustomerAddress,
  StorefrontCustomerProfileResponse
} from '../../core/api/storefront-api.models';

export type StorefrontCheckoutFormState = {
  shippingType: ShippingType;
  selectedAddressId: number | null;
  contactPhone: string;
  manualAddress: string;
  reference: string;
  notes: string;
};

export type StorefrontCheckoutContext = {
  form: StorefrontCheckoutFormState;
  items: StorefrontCartItem[];
  profile: StorefrontCustomerProfileResponse | null;
  selectedAddress: StorefrontCustomerAddress | null;
};

type CheckoutPayloadResult =
  | { ok: true; payload: CreateStorefrontOrderPayload }
  | { ok: false; message: string };

@Injectable({ providedIn: 'root' })
/**
 * Reune las reglas del checkout web en una fachada unica para que la vista no tenga que mezclar
 * precedencia de contacto, direccion, restricciones de carrito y construccion de payloads.
 */
export class StorefrontCheckoutFacade {
  /**
   * Inicializa el formulario con la mejor informacion conocida de la sesion para reducir friccion
   * en el primer render y dejar listos telefono, direccion base y referencia preferida.
   */
  createInitialForm(profile: StorefrontCustomerProfileResponse | null): StorefrontCheckoutFormState {
    const defaults = profile?.checkoutDefaults;

    return {
      shippingType: 'ENVIO',
      selectedAddressId: defaults?.preferredAddressId ?? null,
      contactPhone: defaults?.contactPhone ?? '',
      manualAddress: defaults?.shippingAddress ?? '',
      reference: defaults?.shippingReference ?? '',
      notes: ''
    };
  }

  syncSelectedAddressId(
    selectedAddressId: number | null,
    addresses: StorefrontCustomerAddress[]
  ): number | null {
    if (addresses.some((address) => address.id === selectedAddressId)) {
      return selectedAddressId;
    }

    return addresses.find((address) => address.preferred)?.id ?? null;
  }

  /**
   * Resume la restriccion comercial mas importante del carrito para evitar que el comprador llegue
   * a simular o confirmar una orden con lineas que el backend ya marco como no elegibles.
   */
  checkoutAvailabilityMessage(items: StorefrontCartItem[]): string | null {
    const blockedItem = items.find((item) => !item.canCheckout);

    return blockedItem
      ? `El item ${blockedItem.skuCode} no esta habilitado para checkout en este momento.`
      : null;
  }

  canSimulate(context: StorefrontCheckoutContext): boolean {
    return this.simulationReadinessMessage(context) === null && context.items.length > 0;
  }

  simulationReadinessMessage(context: StorefrontCheckoutContext): string | null {
    const checkoutAvailabilityMessage = this.checkoutAvailabilityMessage(context.items);
    if (checkoutAvailabilityMessage) {
      return checkoutAvailabilityMessage;
    }

    if (!this.resolveContactPhone(context)) {
      return 'Agrega un telefono de contacto antes de simular la orden.';
    }

    if (context.form.shippingType === 'ENVIO' && !this.resolveAddress(context)) {
      return 'Selecciona o escribe una direccion antes de simular el envio.';
    }

    return null;
  }

  /**
   * Construye el payload de simulacion aplicando la misma precedencia que vera el backend en el
   * checkout real para que el costo y la entrega estimada coincidan con la confirmacion posterior.
   */
  buildSimulationPayload(context: StorefrontCheckoutContext): SimulateCheckoutPayload {
    const profile = context.profile;
    if (!profile) {
      throw new Error('No se pudo resolver la sesion del comprador.');
    }

    const contactPhone = this.resolveContactPhone(context);
    if (!contactPhone) {
      throw new Error('Ingresa o selecciona un telefono de contacto para simular el checkout.');
    }

    const payload: SimulateCheckoutPayload = {
      customerName: profile.customer.fullName.trim() || profile.account.email,
      customerEmail: profile.account.email || undefined,
      contactPhone,
      shippingType: context.form.shippingType,
      reference: this.resolveReference(context) ?? undefined,
      notes: this.optionalText(context.form.notes),
      items: context.items.map((item) => ({
        skuId: item.skuId,
        quantity: item.quantity
      }))
    };

    if (context.form.shippingType === 'RETIRO') {
      return payload;
    }

    const address = this.resolveAddress(context);
    if (!address) {
      throw new Error('Ingresa o selecciona una direccion para simular el checkout.');
    }

    return {
      ...payload,
      address
    };
  }

  /**
   * Traduce el formulario de checkout a un comando de creacion de orden web, garantizando que la
   * direccion manual y la direccion guardada no convivan en el mismo payload.
   */
  buildCheckoutPayload(context: StorefrontCheckoutContext): CheckoutPayloadResult {
    const readinessMessage = this.simulationReadinessMessage(context);
    if (readinessMessage) {
      return { ok: false, message: readinessMessage };
    }

    return {
      ok: true,
      payload: {
        contactPhone: this.resolveContactPhone(context) ?? undefined,
        shippingType: context.form.shippingType,
        addressId:
          context.form.shippingType === 'ENVIO' ? context.form.selectedAddressId ?? undefined : undefined,
        address:
          context.form.shippingType === 'ENVIO' && context.form.selectedAddressId === null
            ? this.optionalText(context.form.manualAddress)
            : undefined,
        reference: context.form.shippingType === 'ENVIO' ? this.resolveReference(context) ?? undefined : undefined,
        notes: this.optionalText(context.form.notes)
      }
    };
  }

  private resolveContactPhone(context: StorefrontCheckoutContext): string | null {
    const directPhone = context.form.contactPhone.trim();
    if (directPhone) {
      return directPhone;
    }

    const selectedAddressPhone = context.selectedAddress?.phone?.trim();
    if (selectedAddressPhone) {
      return selectedAddressPhone;
    }

    const defaultsPhone = context.profile?.checkoutDefaults.contactPhone?.trim();
    if (defaultsPhone) {
      return defaultsPhone;
    }

    return context.profile?.customer.phone?.trim() || null;
  }

  private resolveAddress(context: StorefrontCheckoutContext): string | null {
    if (context.form.shippingType === 'RETIRO') {
      return null;
    }

    if (context.form.selectedAddressId !== null) {
      return context.selectedAddress?.address ?? null;
    }

    return context.form.manualAddress.trim() || null;
  }

  private resolveReference(context: StorefrontCheckoutContext): string | null {
    const manualReference = context.form.reference.trim();
    if (manualReference) {
      return manualReference;
    }

    return context.selectedAddress?.reference?.trim() || null;
  }

  private optionalText(value: string): string | undefined {
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : undefined;
  }
}
