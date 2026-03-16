import {
  AdminDashboardAlert,
  AdminMovementType,
  AdminOrderChannel,
  AdminOrderStatus,
  AdminPaymentMethod,
  AdminPurchaseStatus,
  AdminReturnCondition,
  AdminReturnReasonCode,
  AdminSaleStatus,
  AdminShippingStatus,
  AdminShippingType
} from '../../core/api/admin-api.models';

export function formatAdminOrderStatus(status: AdminOrderStatus): string {
  return {
    BORRADOR: 'Borrador',
    CONFIRMADO: 'Confirmado',
    EMPACADO: 'Empacado',
    ENVIADO: 'Enviado',
    ENTREGADO: 'Entregado',
    CANCELADO: 'Cancelado'
  }[status];
}

export function formatAdminOrderChannel(channel: AdminOrderChannel): string {
  return {
    WEB: 'WEB',
    WHATSAPP: 'WhatsApp',
    MOSTRADOR: 'Mostrador'
  }[channel];
}

export function formatAdminShippingType(type: AdminShippingType): string {
  return {
    ENVIO: 'Envio',
    RETIRO: 'Retiro'
  }[type];
}

export function formatAdminShippingStatus(status: AdminShippingStatus): string {
  return {
    PENDIENTE: 'Pendiente',
    EN_RUTA: 'En ruta',
    ENTREGADO: 'Entregado'
  }[status];
}

export function formatAdminPurchaseStatus(status: AdminPurchaseStatus): string {
  return {
    REGISTRADA: 'Registrada',
    RECIBIDA: 'Recibida',
    ANULADA: 'Anulada'
  }[status];
}

export function formatAdminSaleStatus(status: AdminSaleStatus): string {
  return {
    ABIERTA: 'Abierta',
    CERRADA: 'Cerrada'
  }[status];
}

export function formatAdminMovementType(type: AdminMovementType): string {
  return {
    ENTRADA: 'Entrada',
    SALIDA: 'Salida',
    AJUSTE: 'Ajuste',
    DEVOLUCION: 'Devolucion'
  }[type];
}

export function parseMoney(value: string | null | undefined): number {
  if (!value) {
    return 0;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatAdminPaymentMethod(method: AdminPaymentMethod): string {
  return {
    EFECTIVO: 'Efectivo',
    TRANSFERENCIA: 'Transferencia',
    TARJETA: 'Tarjeta'
  }[method];
}

export function formatAdminReturnReasonCode(reasonCode: AdminReturnReasonCode): string {
  return {
    FALLA_TECNICA: 'Falla tecnica',
    ERROR_DESPACHO: 'Error de despacho',
    INCOMPATIBILIDAD: 'Incompatibilidad',
    CAMBIO_DECISION: 'Cambio de decision',
    OTRO: 'Otro'
  }[reasonCode];
}

export function formatAdminReturnCondition(condition: AdminReturnCondition): string {
  return {
    NUEVO: 'Nuevo',
    USADO: 'Usado',
    DEFECTUOSO: 'Defectuoso'
  }[condition];
}

export function formatAdminBoolean(value: boolean, positive = 'Si', negative = 'No'): string {
  return value ? positive : negative;
}

export function alertToneClass(alert: AdminDashboardAlert): string {
  return {
    critical: 'admin-alert--critical',
    warning: 'admin-alert--warning',
    info: 'admin-alert--info'
  }[alert.severity];
}
