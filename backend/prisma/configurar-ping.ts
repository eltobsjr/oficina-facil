/**
 * Guarda no Vault do Supabase a URL da Edge Function `manter-api-acordada`.
 *
 *   npm run db:configurar-ping
 *
 * Lê SUPABASE_URL do `.env` (ignorado pelo git) e monta a URL da função. Assim o endereço do
 * projeto nunca entra no repositório público (R20 e R30). Pode rodar de novo: atualiza o segredo.
 * Rode depois de aplicar a migration e de publicar a função (decisão 016).
 */

import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const NOME_DO_SEGREDO = 'url_funcao_manter_api_acordada';

function exigir(nome: string): string {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Falta a variável ${nome} no .env.`);
  return valor;
}

async function main() {
  const base = exigir('SUPABASE_URL').replace(/\/+$/, '');
  const url = `${base}/functions/v1/manter-api-acordada`;
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: exigir('DATABASE_URL') }),
  });
  try {
    const existente = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id::text FROM vault.secrets WHERE name = ${NOME_DO_SEGREDO}`;
    if (existente[0]) {
      await prisma.$queryRaw`SELECT vault.update_secret(${existente[0].id}::uuid, ${url})`;
      console.log('Segredo da URL da função atualizado no Vault.');
    } else {
      await prisma.$queryRaw`SELECT vault.create_secret(${url}, ${NOME_DO_SEGREDO})`;
      console.log('Segredo da URL da função criado no Vault.');
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((erro: unknown) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exit(1);
});
