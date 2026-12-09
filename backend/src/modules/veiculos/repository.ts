/**
 * Acesso ao banco do módulo de veículos. Único lugar do módulo que fala com o Prisma.
 */

import { prisma, type Prisma, type PrismaClient } from '../../shared/db/prisma.js';
import { deslocamento, type Paginacao } from '../../shared/paginacao.js';

export interface VeiculoRegistro {
  id: string;
  clienteId: string;
  placa: string;
  marca: string;
  modelo: string;
  ano: number;
  cor: string | null;
  quilometragem: number;
  ativo: boolean;
}

export interface DadosNovoVeiculo {
  clienteId: string;
  placa: string;
  marca: string;
  modelo: string;
  ano: number;
  cor: string | null;
  quilometragem: number;
}

export type DadosAlteracaoVeiculo = Partial<Omit<DadosNovoVeiculo, 'clienteId'>>;

export interface FiltrosVeiculos extends Paginacao {
  clienteId?: string | undefined;
  /** Parte da placa, já normalizada. */
  placa?: string | undefined;
}

/** Situação lida dentro da transação, com as linhas travadas, antes de gravar. */
export interface SituacaoDoDestino {
  clienteAtivo: boolean;
  veiculoComOsAtiva: boolean;
}

/** Regra do serviço: lança o erro que desfaz a transação. */
export type Validacao = (situacao: SituacaoDoDestino) => void;

export interface RepositorioVeiculos {
  buscarPorId(id: string): Promise<VeiculoRegistro | null>;
  buscarPorPlaca(placa: string): Promise<VeiculoRegistro | null>;
  listar(filtros: FiltrosVeiculos): Promise<{ itens: VeiculoRegistro[]; total: number }>;
  criar(dados: DadosNovoVeiculo, validar: Validacao): Promise<VeiculoRegistro>;
  atualizar(id: string, dados: DadosAlteracaoVeiculo): Promise<VeiculoRegistro>;
  /** Muda só o dono do veículo; as OS já abertas guardam o cliente da época e não mudam. */
  transferir(id: string, clienteId: string, validar: Validacao): Promise<VeiculoRegistro>;
  inativar(id: string, validar: (comOsAtiva: boolean) => void): Promise<VeiculoRegistro>;
  ativar(id: string): Promise<VeiculoRegistro>;
}

/** Trava o cliente (sempre antes do veículo, para não haver impasse) e diz se está ativo. */
async function travarCliente(tx: Prisma.TransactionClient, id: string): Promise<boolean> {
  const linhas = await tx.$queryRaw<{ ativo: boolean }[]>`
    SELECT ativo FROM clientes WHERE id = ${id}::uuid FOR UPDATE`;
  return linhas[0]?.ativo ?? false;
}

/** Trava o veículo e diz se ele tem OS em andamento. */
async function travarVeiculo(tx: Prisma.TransactionClient, id: string): Promise<boolean> {
  await tx.$queryRaw`SELECT id FROM veiculos WHERE id = ${id}::uuid FOR UPDATE`;
  const osAtivas = await tx.ordemServico.count({
    where: { veiculoId: id, status: { notIn: ['ENTREGUE', 'CANCELADA'] } },
  });
  return osAtivas > 0;
}

export function criarRepositorioPrisma(cliente: () => PrismaClient): RepositorioVeiculos {
  return {
    buscarPorId: (id) => cliente().veiculo.findUnique({ where: { id } }),

    buscarPorPlaca: (placa) => cliente().veiculo.findUnique({ where: { placa } }),

    async listar(filtros) {
      const where = {
        ...(filtros.clienteId ? { clienteId: filtros.clienteId } : {}),
        ...(filtros.placa ? { placa: { contains: filtros.placa } } : {}),
      };
      const [itens, total] = await cliente().$transaction([
        cliente().veiculo.findMany({
          where,
          orderBy: [{ placa: 'asc' }],
          skip: deslocamento(filtros),
          take: filtros.limite,
        }),
        cliente().veiculo.count({ where }),
      ]);
      return { itens, total };
    },

    criar: (dados, validar) =>
      cliente().$transaction(async (tx) => {
        const clienteAtivo = await travarCliente(tx, dados.clienteId);
        validar({ clienteAtivo, veiculoComOsAtiva: false });
        return tx.veiculo.create({ data: dados });
      }),

    atualizar: (id, dados) => cliente().veiculo.update({ where: { id }, data: dados }),

    transferir: (id, clienteId, validar) =>
      cliente().$transaction(async (tx) => {
        const clienteAtivo = await travarCliente(tx, clienteId);
        validar({ clienteAtivo, veiculoComOsAtiva: await travarVeiculo(tx, id) });
        return tx.veiculo.update({ where: { id }, data: { clienteId } });
      }),

    inativar: (id, validar) =>
      cliente().$transaction(async (tx) => {
        validar(await travarVeiculo(tx, id));
        return tx.veiculo.update({ where: { id }, data: { ativo: false } });
      }),

    ativar: (id) => cliente().veiculo.update({ where: { id }, data: { ativo: true } }),
  };
}

export const repositorioPrisma = criarRepositorioPrisma(prisma);
