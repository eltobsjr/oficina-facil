/**
 * Acesso ao banco do módulo de peças e do razão do estoque. Único lugar do módulo que fala com o
 * Prisma. O saldo só muda aqui dentro, junto de uma linha em `movimentacoes_estoque`, na mesma
 * transação (RN07, R14).
 */

import {
  Prisma,
  prisma,
  type PrismaClient,
  type TipoMovimentacao,
} from '../../shared/db/prisma.js';
import { deslocamento, type Paginacao } from '../../shared/paginacao.js';

export interface PecaRegistro {
  id: string;
  codigo: string;
  descricao: string;
  precoCentavos: number;
  saldo: number;
  estoqueMinimo: number;
  ativo: boolean;
}

export interface DadosNovaPeca {
  codigo: string;
  descricao: string;
  precoCentavos: number;
  estoqueMinimo: number;
}

export type DadosAlteracaoPeca = Partial<DadosNovaPeca>;

export interface FiltrosPecas extends Paginacao {
  q?: string | undefined;
  ativo?: boolean | undefined;
  abaixoDoMinimo?: boolean | undefined;
}

export interface MovimentacaoRegistro {
  id: string;
  pecaId: string;
  tipo: TipoMovimentacao;
  quantidade: number;
  custoUnitarioCentavos: number | null;
  documentoOrigem: string | null;
  osId: string | null;
  usuarioId: string;
  criadoEm: Date;
}

export interface DadosEntrada {
  quantidade: number;
  custoUnitarioCentavos: number;
  documentoOrigem: string;
  usuarioId: string;
}

export interface RepositorioPecas {
  buscarPorId(id: string): Promise<PecaRegistro | null>;
  buscarPorCodigo(codigo: string): Promise<PecaRegistro | null>;
  listar(filtros: FiltrosPecas): Promise<{ itens: PecaRegistro[]; total: number }>;
  criar(dados: DadosNovaPeca): Promise<PecaRegistro>;
  atualizar(id: string, dados: DadosAlteracaoPeca): Promise<PecaRegistro>;
  inativar(id: string): Promise<PecaRegistro>;
  /** Soma ao saldo e grava a movimentação de entrada, numa transação. */
  registrarEntrada(
    pecaId: string,
    dados: DadosEntrada,
  ): Promise<{ peca: PecaRegistro; movimentacao: MovimentacaoRegistro }>;
  listarMovimentacoes(
    pecaId: string,
    paginacao: Paginacao,
  ): Promise<{ itens: MovimentacaoRegistro[]; total: number }>;
}

export interface DadosMovimento {
  pecaId: string;
  quantidade: number;
  osId: string;
  usuarioId: string;
}

/**
 * Baixa de estoque dentro da transação de quem chama (UC13). O `UPDATE ... WHERE saldo >= q` é
 * atômico: duas baixas concorrentes nunca deixam o saldo negativo. Devolve `false`, sem gravar
 * nada, se o saldo não cobre a quantidade.
 */
export async function baixarSaldo(tx: Prisma.TransactionClient, d: DadosMovimento) {
  const linhas = await tx.$executeRaw`
    UPDATE pecas SET saldo = saldo - ${d.quantidade}
    WHERE id = ${d.pecaId}::uuid AND saldo >= ${d.quantidade}`;
  if (linhas === 0) return false;
  await tx.movimentacaoEstoque.create({
    data: {
      pecaId: d.pecaId,
      tipo: 'BAIXA',
      quantidade: d.quantidade,
      osId: d.osId,
      usuarioId: d.usuarioId,
    },
  });
  return true;
}

/** Devolve ao saldo uma baixa anterior (remoção de lançamento ou cancelamento), na transação. */
export async function estornarSaldo(tx: Prisma.TransactionClient, d: DadosMovimento) {
  await tx.$executeRaw`
    UPDATE pecas SET saldo = saldo + ${d.quantidade} WHERE id = ${d.pecaId}::uuid`;
  await tx.movimentacaoEstoque.create({
    data: {
      pecaId: d.pecaId,
      tipo: 'ESTORNO',
      quantidade: d.quantidade,
      osId: d.osId,
      usuarioId: d.usuarioId,
    },
  });
}

export function criarRepositorioPrisma(cliente: () => PrismaClient): RepositorioPecas {
  return {
    buscarPorId: (id) => cliente().peca.findUnique({ where: { id } }),

    buscarPorCodigo: (codigo) => cliente().peca.findUnique({ where: { codigo } }),

    async listar(filtros) {
      let idsAbaixo: string[] | undefined;
      if (filtros.abaixoDoMinimo !== undefined) {
        const linhas = await cliente().$queryRaw<{ id: string }[]>(
          filtros.abaixoDoMinimo
            ? Prisma.sql`SELECT id FROM pecas WHERE ativo AND saldo < estoque_minimo`
            : Prisma.sql`SELECT id FROM pecas WHERE saldo >= estoque_minimo`,
        );
        idsAbaixo = linhas.map((l) => l.id);
      }
      const where = {
        ...(filtros.ativo === undefined ? {} : { ativo: filtros.ativo }),
        ...(idsAbaixo ? { id: { in: idsAbaixo } } : {}),
        ...(filtros.q
          ? {
              OR: [
                { codigo: { contains: filtros.q, mode: 'insensitive' as const } },
                { descricao: { contains: filtros.q, mode: 'insensitive' as const } },
              ],
            }
          : {}),
      };
      const [itens, total] = await cliente().$transaction([
        cliente().peca.findMany({
          where,
          orderBy: [{ descricao: 'asc' }, { id: 'asc' }],
          skip: deslocamento(filtros),
          take: filtros.limite,
        }),
        cliente().peca.count({ where }),
      ]);
      return { itens, total };
    },

    criar: (dados) => cliente().peca.create({ data: { ...dados, saldo: 0 } }),

    atualizar: (id, dados) => cliente().peca.update({ where: { id }, data: dados }),

    inativar: (id) => cliente().peca.update({ where: { id }, data: { ativo: false } }),

    registrarEntrada: (pecaId, d) =>
      cliente().$transaction(async (tx) => {
        await tx.$executeRaw`
          UPDATE pecas SET saldo = saldo + ${d.quantidade} WHERE id = ${pecaId}::uuid`;
        const movimentacao = await tx.movimentacaoEstoque.create({
          data: {
            pecaId,
            tipo: 'ENTRADA',
            quantidade: d.quantidade,
            custoUnitarioCentavos: d.custoUnitarioCentavos,
            documentoOrigem: d.documentoOrigem,
            usuarioId: d.usuarioId,
          },
        });
        const peca = await tx.peca.findUniqueOrThrow({ where: { id: pecaId } });
        return { peca, movimentacao };
      }),

    async listarMovimentacoes(pecaId, paginacao) {
      const [itens, total] = await cliente().$transaction([
        cliente().movimentacaoEstoque.findMany({
          where: { pecaId },
          orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }],
          skip: deslocamento(paginacao),
          take: paginacao.limite,
        }),
        cliente().movimentacaoEstoque.count({ where: { pecaId } }),
      ]);
      return { itens, total };
    },
  };
}

export const repositorioPrisma = criarRepositorioPrisma(prisma);
