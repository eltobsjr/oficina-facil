/**
 * Instância única do PrismaClient (Prisma 7 com driver adapter pg).
 *
 * Reexporta tipos e enums do client gerado, para que o resto do código importe daqui e não de
 * `generated/`. `pingBanco()` alimenta o `/health`.
 */

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';
import { env } from '../../config/env.js';

export * from '../../generated/prisma/client.js';

let cliente: PrismaClient | undefined;

export function prisma(): PrismaClient {
  if (!cliente) {
    const adapter = new PrismaPg({ connectionString: env().DATABASE_URL });
    // Cada consulta vai até o banco e volta (API e banco em regiões diferentes): os 5 s padrão
    // não bastam para as transações da OS. O teto fica abaixo dos 20 s que o app espera.
    cliente = new PrismaClient({
      adapter,
      transactionOptions: { maxWait: 5_000, timeout: 15_000 },
    });
  }
  return cliente;
}

export async function desconectarPrisma(): Promise<void> {
  await cliente?.$disconnect();
  cliente = undefined;
}

export async function pingBanco(): Promise<boolean> {
  try {
    await prisma().$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
