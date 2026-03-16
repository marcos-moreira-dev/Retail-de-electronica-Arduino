import { RoleName } from '@prisma/client';

/**
 * Representa el shape estable que la estrategia JWT administrativa adjunta a `req.user` para que
 * controladores, auditoria y guards compartan un contrato tipado en lugar de depender de `any`.
 */
export type AuthenticatedAdminUser = {
  id: number;
  name: string;
  username: string;
  role: RoleName;
};

/**
 * Representa la identidad autenticada del comprador web una vez validado el JWT de storefront.
 * Se usa para mantener tipados los endpoints autenticados del canal ecommerce.
 */
export type AuthenticatedStorefrontUser = {
  accountId: number;
  customerId: number;
  email: string;
  fullName: string;
};
