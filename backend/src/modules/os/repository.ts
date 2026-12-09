/**
 * Acesso ao banco do módulo de ordens de serviço. Único lugar do módulo que fala com o Prisma.
 */

import { prisma, type Prisma, type PrismaClient, type StatusOs } from '../../shared/db/prisma.js';
import { deslocamento, type Paginacao } from '../../shared/paginacao.js';

export interface OsRegistro {
  id: string;
  numero: number;
  status: StatusOs;
  queixa: string;
  quilometragemEntrada: number;
  abertaEm: Date;
  cliente: { id: string; nome: string; documento: string; telefone: string };
  veiculo: { id: string; placa: string; marca: string; modelo: string };
  diagnostico?: { texto: string; finalizado: boolean } | null;
}

export interface GravacaoDeDiagnostico {
  osId: string;
  texto: string;
  mecanicoId: string;
  /** `false` guarda o rascunho e a OS continua `ABERTA`. */
  finalizar: boolean;
  agora: Date;
}

/** Regra do serviço sobre o estado lido com a OS travada. */
export type ValidacaoDeEstado = (estado: StatusOs | null) => void;

export interface AberturaDeOs {
  clienteId: string;
  veiculoId: string;
  queixa: string;
  quilometragemEntrada: number;
  usuarioId: string;
  abertaEm: Date;
}

/** Situação lida dentro da transação, com cliente e veículo travados. */
export interface SituacaoDaAbertura {
  cliente: { ativo: boolean } | null;
  veiculo: { clienteId: string; ativo: boolean } | null;
  osAtiva: { id: string; numero: number; status: StatusOs } | null;
}

/** Regra do serviço: lança o erro que desfaz a transação. */
export type ValidacaoDeAbertura = (situacao: SituacaoDaAbertura) => void;

export interface FiltrosOs extends Paginacao {
  /** Quando presente, só OS nestes estados. */
  estados?: StatusOs[] | undefined;
}

export interface RepositorioOs {
  /**
   * Numa só transação: valida, cria a OS em `ABERTA`, grava o histórico e, se a quilometragem de
   * entrada for maior que a do veículo, atualiza o cadastro.
   */
  abrir(abertura: AberturaDeOs, validar: ValidacaoDeAbertura): Promise<OsRegistro>;
  /**
   * Numa só transação, com a OS travada: valida, grava o diagnóstico e, ao finalizar, leva a OS a
   * `DIAGNOSTICADA` com o mecânico e o histórico.
   */
  diagnosticar(gravacao: GravacaoDeDiagnostico, validar: ValidacaoDeEstado): Promise<OsRegistro>;
  buscarPorId(id: string): Promise<OsRegistro | null>;
  listar(filtros: FiltrosOs): Promise<{ itens: OsRegistro[]; total: number }>;
}

const COM_CLIENTE_E_VEICULO = {
  cliente: { select: { id: true, nome: true, documento: true, telefone: true } },
  veiculo: { select: { id: true, placa: true, marca: true, modelo: true } },
  diagnostico: { select: { texto: true, finalizado: true } },
};

/** Trava a OS até o fim da transação (clique duplo) e devolve o estado. */
async function travarOs(tx: Prisma.TransactionClient, id: string): Promise<StatusOs | null> {
  const linhas = await tx.$queryRaw<{ status: StatusOs }[]>`
    SELECT status FROM ordens_servico WHERE id = ${id}::uuid FOR UPDATE`;
  return linhas[0]?.status ?? null;
}

export function criarRepositorioPrisma(cliente: () => PrismaClient): RepositorioOs {
  return {
    abrir: (a, validar) =>
      cliente().$transaction(async (tx) => {
        // Ordem fixa das travas (cliente, depois veículo), a mesma da transferência de veículo.
        await tx.$queryRaw`SELECT id FROM clientes WHERE id = ${a.clienteId}::uuid FOR UPDATE`;
        await tx.$queryRaw`SELECT id FROM veiculos WHERE id = ${a.veiculoId}::uuid FOR UPDATE`;
        const dono = await tx.cliente.findUnique({ where: { id: a.clienteId } });
        const carro = await tx.veiculo.findUnique({ where: { id: a.veiculoId } });
        const osAtiva = await tx.ordemServico.findFirst({
          where: { veiculoId: a.veiculoId, status: { notIn: ['ENTREGUE', 'CANCELADA'] } },
          select: { id: true, numero: true, status: true },
        });
        validar({ cliente: dono, veiculo: carro, osAtiva });

        const os = await tx.ordemServico.create({
          data: {
            clienteId: a.clienteId,
            veiculoId: a.veiculoId,
            queixa: a.queixa,
            quilometragemEntrada: a.quilometragemEntrada,
            abertaPorId: a.usuarioId,
            abertaEm: a.abertaEm,
            transicoes: {
              create: { para: 'ABERTA', usuarioId: a.usuarioId, criadoEm: a.abertaEm },
            },
          },
          include: COM_CLIENTE_E_VEICULO,
        });
        await tx.veiculo.updateMany({
          where: { id: a.veiculoId, quilometragem: { lt: a.quilometragemEntrada } },
          data: { quilometragem: a.quilometragemEntrada },
        });
        return os;
      }),

    diagnosticar: (g, validar) =>
      cliente().$transaction(async (tx) => {
        validar(await travarOs(tx, g.osId));
        const dados = { texto: g.texto, finalizado: g.finalizar, mecanicoId: g.mecanicoId };
        await tx.diagnostico.upsert({
          where: { osId: g.osId },
          create: { ...dados, osId: g.osId },
          update: dados,
        });
        if (g.finalizar) {
          await tx.ordemServico.update({
            where: { id: g.osId },
            data: { status: 'DIAGNOSTICADA', mecanicoId: g.mecanicoId },
          });
          await tx.historicoTransicao.create({
            data: {
              osId: g.osId,
              de: 'ABERTA',
              para: 'DIAGNOSTICADA',
              usuarioId: g.mecanicoId,
              criadoEm: g.agora,
            },
          });
        }
        return tx.ordemServico.findUniqueOrThrow({
          where: { id: g.osId },
          include: COM_CLIENTE_E_VEICULO,
        });
      }),

    buscarPorId: (id) =>
      cliente().ordemServico.findUnique({ where: { id }, include: COM_CLIENTE_E_VEICULO }),

    async listar(filtros) {
      const where = filtros.estados ? { status: { in: filtros.estados } } : {};
      const [itens, total] = await cliente().$transaction([
        cliente().ordemServico.findMany({
          where,
          include: COM_CLIENTE_E_VEICULO,
          orderBy: [{ numero: 'desc' }],
          skip: deslocamento(filtros),
          take: filtros.limite,
        }),
        cliente().ordemServico.count({ where }),
      ]);
      return { itens, total };
    },
  };
}

export const repositorioPrisma = criarRepositorioPrisma(prisma);
