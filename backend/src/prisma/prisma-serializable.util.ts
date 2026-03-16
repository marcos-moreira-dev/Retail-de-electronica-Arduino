import { Prisma } from '@prisma/client';

import { PrismaService } from './prisma.service';

type SerializableTransactionRunner<T> = (
  tx: Prisma.TransactionClient,
) => Promise<T>;

/**
 * Ejecuta transacciones serializables con un numero corto de reintentos para absorber conflictos
 * transitorios de concurrencia sin obligar a que cada repositorio replique la misma ceremonia.
 */
export async function runSerializableTransactionWithRetry<T>(
  prisma: PrismaService,
  runner: SerializableTransactionRunner<T>,
  options?: { maxRetries?: number },
): Promise<T> {
  const maxRetries = options?.maxRetries ?? 2;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await prisma.$transaction((tx) => runner(tx), {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      if (isSerializableRetryableError(error) && attempt < maxRetries) {
        continue;
      }

      throw error;
    }
  }

  throw new Error('La transaccion serializable agoto sus reintentos sin devolver resultado.');
}

/**
 * Prisma usa `P2034` cuando Postgres detecta una anomalia serializable o un write conflict que
 * conviene reintentar de forma automatica en operaciones cortas y deterministas.
 */
export function isSerializableRetryableError(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034'
  );
}
