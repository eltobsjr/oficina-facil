/**
 * Acesso ao banco dos avisos dentro do app (decisão 010).
 */

import { prisma, type Prisma, type PrismaClient, type TipoAviso } from '../../shared/db/prisma.js';
import { deslocamento, type Paginacao } from '../../shared/paginacao.js';

export interface AvisoRegistro {
  id: string;
  tipo: TipoAviso;
  osId: string | null;
  osNumero: number | null;
  lidoEm: Date | null;
  criadoEm: Date;
}

export interface RepositorioAvisos {
  listar(
    destinatarioId: string,
    paginacao: Paginacao,
  ): Promise<{ itens: AvisoRegistro[]; total: number }>;
  /** `false` se o aviso não existe ou é de outra pessoa. */
  marcarLido(id: string, destinatarioId: string, agora: Date): Promise<boolean>;
}

/** Um aviso por destinatário: um usuário específico ou todos os ativos de um perfil. */
export async function criarAvisos(
  tx: Prisma.TransactionClient,
  aviso: { tipo: TipoAviso; osId: string; pecaId?: string },
  para: { usuarioId: string } | { perfil: 'ATENDENTE' | 'GERENTE' | 'ALMOXARIFE' },
): Promise<void> {
  const ids =
    'usuarioId' in para
      ? [para.usuarioId]
      : (
          await tx.perfilUsuario.findMany({
            where: { perfil: para.perfil, ativo: true },
            select: { usuarioId: true },
          })
        ).map((p) => p.usuarioId);
  await tx.aviso.createMany({ data: ids.map((destinatarioId) => ({ ...aviso, destinatarioId })) });
}

export function criarRepositorioPrisma(cliente: () => PrismaClient): RepositorioAvisos {
  return {
    async listar(destinatarioId, paginacao) {
      const where = { destinatarioId };
      const [linhas, total] = await cliente().$transaction([
        cliente().aviso.findMany({
          where,
          orderBy: { criadoEm: 'desc' },
          skip: deslocamento(paginacao),
          take: paginacao.limite,
        }),
        cliente().aviso.count({ where }),
      ]);
      // `avisos` não tem relação com a OS no modelo: o número vem numa segunda consulta.
      const ordens = await cliente().ordemServico.findMany({
        where: { id: { in: linhas.flatMap((a) => (a.osId ? [a.osId] : [])) } },
        select: { id: true, numero: true },
      });
      const numeros = new Map(ordens.map((o) => [o.id, o.numero]));
      return {
        itens: linhas.map((a) => ({ ...a, osNumero: numeros.get(a.osId ?? '') ?? null })),
        total,
      };
    },

    async marcarLido(id, destinatarioId, agora) {
      const existe = await cliente().aviso.count({ where: { id, destinatarioId } });
      await cliente().aviso.updateMany({
        where: { id, destinatarioId, lidoEm: null },
        data: { lidoEm: agora },
      });
      return existe > 0;
    },
  };
}

export const repositorioPrisma = criarRepositorioPrisma(prisma);
