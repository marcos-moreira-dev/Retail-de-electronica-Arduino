import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { StorefrontApiService } from '../../core/api/storefront-api.service';
import {
  CheckoutSimulation,
  StorefrontCartItem,
  StorefrontCustomerAddress,
  StorefrontCustomerProfileResponse,
  StorefrontOrder,
} from '../../core/api/storefront-api.models';
import { parseMoney } from '../../shared/utils/storefront-format.utils';
import {
  StorefrontCheckoutContext,
  StorefrontCheckoutFacade,
  StorefrontCheckoutFormState,
} from './storefront-checkout.facade';

type CheckoutSubmissionResult =
  | { ok: true; order: StorefrontOrder }
  | { ok: false; message: string };

@Injectable({ providedIn: 'root' })
/**
 * Orquesta lecturas y escrituras del checkout para que el componente no tenga que mezclar estado de
 * pantalla con detalles de API, contexto derivado y resultados de simulacion/confirmacion.
 */
export class StorefrontCheckoutFlowFacade {
  private readonly api = inject(StorefrontApiService);
  private readonly checkoutFacade = inject(StorefrontCheckoutFacade);

  async loadAddresses(): Promise<StorefrontCustomerAddress[]> {
    return firstValueFrom(this.api.listAddresses());
  }

  findSelectedAddress(
    addresses: StorefrontCustomerAddress[],
    selectedAddressId: number | null,
  ): StorefrontCustomerAddress | null {
    return addresses.find((address) => address.id === selectedAddressId) ?? null;
  }

  /**
   * Reconstruye una foto consistente del checkout visible para reutilizar la misma forma de contexto
   * tanto en simulacion como en submit y evitar divergencias entre ambas fases del flujo.
   */
  buildContext(data: {
    form: StorefrontCheckoutFormState;
    items: StorefrontCartItem[];
    profile: StorefrontCustomerProfileResponse | null;
    addresses: StorefrontCustomerAddress[];
  }): StorefrontCheckoutContext {
    return {
      form: data.form,
      items: data.items,
      profile: data.profile,
      selectedAddress: this.findSelectedAddress(
        data.addresses,
        data.form.selectedAddressId,
      ),
    };
  }

  displayedSubtotal(
    subtotal: number,
    simulation: CheckoutSimulation | null,
  ): number {
    return simulation ? parseMoney(simulation.totals.subtotal) : subtotal;
  }

  simulationShippingCost(simulation: CheckoutSimulation | null): number {
    return parseMoney(simulation?.totals.shippingCost);
  }

  simulationTotal(simulation: CheckoutSimulation | null): number {
    return parseMoney(simulation?.totals.total);
  }

  async simulate(context: StorefrontCheckoutContext): Promise<CheckoutSimulation> {
    return firstValueFrom(
      this.api.simulateCheckout(this.checkoutFacade.buildSimulationPayload(context)),
    );
  }

  /**
   * Confirma la orden web usando la misma llave de simulacion como idempotencia para que el retry
   * recupere la misma orden si el primer submit alcanzo a persistirse en backend.
   */
  async submit(
    context: StorefrontCheckoutContext,
    simulationId: string,
  ): Promise<CheckoutSubmissionResult> {
    const payload = this.checkoutFacade.buildCheckoutPayload(context);
    if (!payload.ok) {
      return { ok: false, message: payload.message };
    }

    const order = await firstValueFrom(
      this.api.checkout(payload.payload, {
        idempotencyKey: simulationId,
      }),
    );

    return { ok: true, order };
  }
}
