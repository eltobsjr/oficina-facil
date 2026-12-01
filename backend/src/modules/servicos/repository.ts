/**
 * Acesso ao banco do módulo de serviços. Único lugar do módulo que fala com o Prisma.
 */

import { prisma, type PrismaClient } from '../../shared/db/prisma.js';
import { deslocamento, type Paginacao } from '../../shared/paginacao.js';

export interface ServicoRegistro {
  id: string;
  codigo: string;
  descricao: string;
  valorCentavos: number;
  tempoEstimadoMin: number;
  ativo: boolean;
}

export interface DadosNovoServico {
  codigo: string;
  descricao: string;
  valorCentavos: number;
  tempoEstimadoMin: number;
}

export type DadosAlteracaoServico = Partial<DadosNovoServico>;

export interface FiltrosServicos extends Paginacao {
  q?: string | undefined;
  ativo?: boolean | undefined;
}

export interface RepositorioServicos {
  buscarPorId(id: string): Promise<ServicoRegistro | null>;
  buscarPorCodigo(codigo: string): Promise<ServicoRegistro | null>;
  listar(filtros: FiltrosServicos): Promise<{ itens: ServicoRegistro[]; total: number }>;
  criar(dados: DadosNovoServico): Promise<ServicoRegistro>;
  atualizar(id: string, dados: DadosAlteracaoServico): Promise<ServicoRegistro>;
  inativar(id: string): Promise<ServicoRegistro>;
}

export function criarRepositorioPrisma(cliente: () => PrismaClient): RepositorioServicos {
  return {
    buscarPorId: (id) => cliente().servico.findUnique({ where: { id } }),

    buscarPorCodigo: (codigo) => cliente().servico.findUnique({ where: { codigo } }),

    async listar(filtros) {
      const where = {
        ...(filtros.ativo === undefined ? {} : { ativo: filtros.ativo }),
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
        cliente().servico.findMany({
          where,
          orderBy: [{ descricao: 'asc' }, { id: 'asc' }],
          skip: deslocamento(filtros),
          take: filtros.limite,
        }),
        cliente().servico.count({ where }),
      ]);
      return { itens, total };
    },

    criar: (dados) => cliente().servico.create({ data: dados }),

    atualizar: (id, dados) => cliente().servico.update({ where: { id }, data: dados }),

    inativar: (id) => cliente().servico.update({ where: { id }, data: { ativo: false } }),
  };
}

export const repositorioPrisma = criarRepositorioPrisma(prisma);
