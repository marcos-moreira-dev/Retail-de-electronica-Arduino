/**
 * Señala que una operacion mutable leyo un estado del dominio que cambio antes de confirmar la
 * transaccion, por lo que el cliente debe refrescar y reintentar desde una vista actualizada.
 */
export class DomainStateConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainStateConflictError';
  }
}

/**
 * Señala que la disponibilidad calculada para una operacion critica ya no alcanza a cubrir la
 * demanda solicitada en el momento de confirmar la transaccion protegida.
 */
export class InventoryAvailabilityConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InventoryAvailabilityConflictError';
  }
}
