import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { StorefrontApiService } from '../api/storefront-api.service';
import {
  StorefrontCustomerProfileResponse,
  UpdateStorefrontProfilePayload
} from '../api/storefront-api.models';
import { resolveApiErrorMessage } from '../api/storefront-api.utils';
import { STOREFRONT_RUNTIME_CONFIG } from '../config/storefront-runtime-config';

type SessionState = {
  accessToken: string | null;
  profile: StorefrontCustomerProfileResponse | null;
  initialized: boolean;
  loading: boolean;
  errorMessage: string | null;
};

@Injectable({ providedIn: 'root' })
export class StorefrontSessionService {
  private readonly api = inject(StorefrontApiService);
  private readonly runtimeConfig = inject(STOREFRONT_RUNTIME_CONFIG);
  private readonly state = signal<SessionState>({
    accessToken: null,
    profile: null,
    initialized: false,
    loading: false,
    errorMessage: null
  });

  readonly accessToken = computed(() => this.state().accessToken);
  readonly profile = computed(() => this.state().profile);
  readonly initialized = computed(() => this.state().initialized);
  readonly loading = computed(() => this.state().loading);
  readonly errorMessage = computed(() => this.state().errorMessage);
  readonly isAuthenticated = computed(() => this.state().profile !== null);
  readonly googleLoginConfigured = computed(() => this.runtimeConfig.googleClientId.length > 0);
  readonly customerName = computed(
    () => this.profile()?.customer.fullName || this.profile()?.account.email || 'Cliente'
  );

  /**
   * Rehidrata la sesion del comprador desde la cookie HttpOnly emitida por el backend. Si no hay
   * sesion activa, tolera el `401` inicial sin dejar ruido funcional en el storefront.
   */
  async bootstrap(): Promise<void> {
    this.patchState({ loading: true, errorMessage: null });

    try {
      const profile = await firstValueFrom(this.api.getMe());

      if (!profile) {
        this.clearSession();
        return;
      }

      this.patchState({
        profile,
        initialized: true,
        loading: false,
        errorMessage: null
      });
    } catch (error) {
      const errorMessage =
        error instanceof HttpErrorResponse && error.status === 401
          ? null
          : resolveApiErrorMessage(error, 'No pudimos recuperar tu cuenta en este momento.');
      this.clearSession(errorMessage);
    }
  }

  async loginWithGoogle(idToken: string): Promise<void> {
    this.patchState({ loading: true, errorMessage: null });

    try {
      const session = await firstValueFrom(this.api.loginWithGoogle({ idToken }));
      const { accessToken: _accessToken, ...profile } = session;

      this.patchState({
        accessToken: null,
        profile,
        initialized: true,
        loading: false,
        errorMessage: null
      });
    } catch (error) {
      const message = resolveApiErrorMessage(
        error,
        'No pudimos iniciar sesion en tu cuenta. Intentalo de nuevo en un momento.',
      );
      this.patchState({
        accessToken: null,
        profile: null,
        initialized: true,
        loading: false,
        errorMessage: message
      });
      throw error;
    }
  }

  async refreshProfile(): Promise<StorefrontCustomerProfileResponse | null> {
    try {
      const profile = await firstValueFrom(this.api.getMe());

      if (!profile) {
        this.clearSession();
        return null;
      }

      this.patchState({
        profile,
        initialized: true,
        errorMessage: null
      });

      return profile;
    } catch (error) {
      this.clearSession(resolveApiErrorMessage(error, 'No se pudo refrescar la sesion.'));
      return null;
    }
  }

  async updateProfile(
    payload: UpdateStorefrontProfilePayload
  ): Promise<StorefrontCustomerProfileResponse | null> {
    this.patchState({ loading: true, errorMessage: null });

    try {
      const profile = await firstValueFrom(this.api.updateMe(payload));

      if (!profile) {
        this.clearSession();
        return null;
      }

      this.patchState({
        profile,
        initialized: true,
        loading: false,
        errorMessage: null
      });

      return profile;
    } catch (error) {
      const message = resolveApiErrorMessage(error, 'No se pudo actualizar el perfil.');
      this.patchState({ loading: false, errorMessage: message });
      throw error;
    }
  }

  /**
   * Revoca la sesion tambien del lado servidor cuando el comprador aun tiene un bearer vigente, sin
   * renunciar a limpiar el navegador si la llamada remota falla o la sesion ya habia expirado.
   */
  async logoutEverywhere(): Promise<void> {
    const profile = this.profile();

    try {
      if (profile) {
        await firstValueFrom(this.api.logout());
      }
    } catch {
      // Best effort: el comprador debe poder salir aunque la revocacion remota falle.
    } finally {
      this.clearSession();
    }
  }

  logout(): void {
    this.patchState({
      accessToken: null,
      profile: null,
      initialized: true,
      loading: false,
      errorMessage: null
    });
  }

  private clearSession(errorMessage: string | null = null): void {
    this.patchState({
      accessToken: null,
      profile: null,
      initialized: true,
      loading: false,
      errorMessage
    });
  }

  private patchState(partial: Partial<SessionState>): void {
    this.state.update((current) => ({
      ...current,
      ...partial
    }));
  }
}
