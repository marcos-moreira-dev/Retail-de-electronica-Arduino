/**
 * Genera llaves de idempotencia cortas y suficientemente unicas para envios criticos del backoffice
 * sin depender de una libreria externa ni asumir siempre la presencia de `crypto.randomUUID`.
 */
export function buildAdminIdempotencyKey(scope: string): string {
  const randomPart =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  return `${scope}:${randomPart}`;
}
