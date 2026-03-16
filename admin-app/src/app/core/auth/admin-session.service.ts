import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AdminApiService } from '../api/admin-api.service';
import { AdminCurrentUser, AdminLoginPayload, AdminRoleName } from '../api/admin-api.models';
import { resolveAdminApiErrorMessage } from '../api/admin-api.utils';

type SessionState = {
  accessToken: string | null;
  user: AdminCurrentUser | null;
  initialized: boolean;
  loading: boolean;
  errorMessage: string | null;
};

@Injectable({ providedIn: 'root' })
export class AdminSessionService {
  private readonly api = inject(AdminApiService);
  private readonly state = signal<SessionState>({
    accessToken: null,
    user: null,
    initialized: false,
    loading: false,
    errorMessage: null
  });

  readonly accessToken = computed(() => this.state().accessToken);
  readonly user = computed(() => this.state().user);
  readonly initialized = computed(() => this.state().initialized);
  readonly loading = computed(() => this.state().loading);
  readonly errorMessage = computed(() => this.state().errorMessage);
  readonly isAuthenticated = computed(() => this.state().user !== null);
  readonly displayName = computed(() => this.user()?.name || this.user()?.username || 'Usuario');
  readonly roleName = computed(() => this.user()?.role.name || 'SIN_ROL');

  hasAnyRole(roles: AdminRoleName[]): boolean {
    const currentRole = this.user()?.role.name;
    return !!currentRole && roles.includes(currentRole);
  }

  /**
   * Rehidrata la sesion desde la cookie HttpOnly emitida por el backend, sin depender de tokens
   * persistidos en `localStorage` y tolerando un `401` inicial cuando el navegador no tiene sesion.
   */
  async bootstrap(): Promise<void> {
    this.patchState({ loading: true, errorMessage: null });

    try {
      const user = await firstValueFrom(this.api.getMe());
      this.patchState({
        user,
        initialized: true,
        loading: false,
        errorMessage: null
      });
    } catch (error) {
      const errorMessage =
        error instanceof HttpErrorResponse && error.status === 401
          ? null
          : resolveAdminApiErrorMessage(error, 'No pudimos recuperar tu acceso en este momento.');
      this.clearSession(errorMessage);
    }
  }

  async login(payload: AdminLoginPayload): Promise<void> {
    this.patchState({ loading: true, errorMessage: null });

    try {
      await firstValueFrom(this.api.login(payload));

      const user = await firstValueFrom(this.api.getMe());
      this.patchState({
        accessToken: null,
        user,
        initialized: true,
        loading: false,
        errorMessage: null
      });
    } catch (error) {
      const message = resolveAdminApiErrorMessage(
        error,
        'No pudimos iniciar sesion. Revisa tus datos e intentalo otra vez.',
      );
      this.patchState({
        accessToken: null,
        user: null,
        initialized: true,
        loading: false,
        errorMessage: message
      });
      throw error;
    }
  }

  /**
   * Revoca la sesion tambien del lado servidor cuando todavia existe bearer local, pero conserva un
   * fallback de limpieza local para no dejar al navegador atrapado si la red o el backend fallan.
   */
  async logoutEverywhere(): Promise<void> {
    const user = this.user();

    try {
      if (user) {
        await firstValueFrom(this.api.logout());
      }
    } catch {
      // Best effort: la revocacion remota no debe impedir limpiar la sesion del navegador.
    } finally {
      this.clearSession();
    }
  }

  logout(): void {
    this.clearSession();
  }

  private clearSession(errorMessage: string | null = null): void {
    this.patchState({
      accessToken: null,
      user: null,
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
