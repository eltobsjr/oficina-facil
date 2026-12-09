/** Leitura das OS entregues no período; o faturamento não grava nada. */

import type { PrismaClient } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/db/prisma.js';
import { intervalo } from '../../shared/periodo.js';

export interface OsEntregue {
  id: string;
  numero: number;
  clienteNome: string;
  mecanicoNome: string | null;
  entregueEm: Date;
  pagamentos: { forma: 'DINHEIRO' | 'CARTAO' | 'PIX'; valorCentavos: number }[];
  /** Serviços cobrados (orçamento e complementos aprovados), antes do desconto. */
  servicos: { descricao: string; quantidade: number; valorUnitarioCentavos: number }[];
}

export interface RepositorioFaturamento {
  entregues(de: string, ate: string): Promise<OsEntregue[]>;
}

export function criarRepositorioPrisma(cliente: () => PrismaClient): RepositorioFaturamento {
  return {
    async entregues(de, ate) {
      const linhas = await cliente().ordemServico.findMany({
        where: { status: 'ENTREGUE', entregueEm: intervalo(de, ate) },
        include: {
          cliente: { select: { nome: true } },
          mecanico: { select: { nome: true } },
          pagamentos: { select: { forma: true, valorCentavos: true } },
          orcamentos: {
            where: { OR: [{ numero: 0 }, { situacao: 'APROVADO' }] },
            include: { itens: { where: { tipo: 'SERVICO' } } },
          },
        },
        orderBy: { entregueEm: 'asc' },
      });
      return linhas.map((os) => ({
        id: os.id,
        numero: os.numero,
        clienteNome: os.cliente.nome,
        mecanicoNome: os.mecanico?.nome ?? null,
        entregueEm: os.entregueEm!,
        pagamentos: os.pagamentos,
        servicos: os.orcamentos.flatMap((o) => o.itens),
      }));
    },
  };
}

export const repositorioPrisma = criarRepositorioPrisma(prisma);
