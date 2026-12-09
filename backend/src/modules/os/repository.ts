/**
 * Acesso ao banco do módulo de ordens de serviço. Único lugar do módulo que fala com o Prisma.
 */

import { prisma, type Prisma, type PrismaClient, type StatusOs } from '../../shared/db/prisma.js';
import { deslocamento, type Paginacao } from '../../shared/paginacao.js';
import type {
  Autorizacao,
  ItemDoCatalogo,
  ItemDoOrcamento,
  ItemPedido,
  Orcamento,
} from './orcamento.js';

export interface OsRegistro {
  id: string;
  numero: number;
  status: StatusOs;
  queixa: string;
  quilometragemEntrada: number;
  abertaEm: Date;
  cliente: { id: string; nome: string; documento: string; telefone: string };
  veiculo: { id: string; placa: string; marca: string; modelo: string };
  diagnostico?: { texto: string; finalizado: boolean; itens: ItemDoOrcamento[] } | null;
  orcamento?: Orcamento | null;
}

/** O que o orçamento precisa saber, lido com a OS travada. */
export interface SituacaoDoOrcamento {
  estado: StatusOs | null;
  anteriores: ItemDoOrcamento[];
  catalogo: ItemDoCatalogo[];
}

export interface SituacaoDaConfirmacao {
  estado: StatusOs | null;
  orcamento: Orcamento | null;
  autorizacoes: Autorizacao[];
}

export interface GravacaoDeDiagnostico {
  osId: string;
  texto: string;
  mecanicoId: string;
  /** `false` guarda o rascunho e a OS continua `ABERTA`. */
  finalizar: boolean;
  agora: Date;
  itens: ItemPedido[];
}

/** Regra do serviço sobre o estado lido com a OS travada. */
export type ValidacaoDeEstado = (estado: StatusOs | null, catalogo: ItemDoCatalogo[]) => void;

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
  /** Substitui os itens e o desconto pelo que `montar` devolver. */
  orcar(
    osId: string,
    pedidos: ItemPedido[],
    montar: (situacao: SituacaoDoOrcamento) => Orcamento,
  ): Promise<OsRegistro>;
  /** Confirma o orçamento e leva a OS a `AGUARDANDO_APROVACAO`, com histórico. */
  confirmarOrcamento(
    osId: string,
    usuarioId: string,
    agora: Date,
    validar: (situacao: SituacaoDaConfirmacao) => void,
  ): Promise<OsRegistro>;
  buscarPorId(id: string): Promise<OsRegistro | null>;
  listar(filtros: FiltrosOs): Promise<{ itens: OsRegistro[]; total: number }>;
}

const COM_CLIENTE_E_VEICULO = {
  cliente: { select: { id: true, nome: true, documento: true, telefone: true } },
  veiculo: { select: { id: true, placa: true, marca: true, modelo: true } },
  diagnostico: { include: { itens: { include: { servico: true, peca: true } } } },
  orcamento: { include: { itens: { orderBy: [{ tipo: 'asc' }, { descricao: 'asc' }] } } },
} satisfies Prisma.OrdemServicoInclude;

type LinhaDeOs = Prisma.OrdemServicoGetPayload<{ include: typeof COM_CLIENTE_E_VEICULO }>;

function paraOrcamento(o: LinhaDeOs['orcamento']): Orcamento | null {
  if (!o) return null;
  return {
    subtotalCentavos: o.subtotalCentavos,
    descontoCentavos: o.descontoCentavos,
    totalCentavos: o.totalCentavos,
    itens: o.itens.map((i) => ({
      tipo: i.tipo,
      id: (i.servicoId ?? i.pecaId)!,
      descricao: i.descricao,
      quantidade: i.quantidade,
      valorUnitarioCentavos: i.valorUnitarioCentavos,
    })),
  };
}

/** Os itens do diagnóstico não têm preço próprio: mostram o do catálogo hoje. */
function paraDiagnostico(d: LinhaDeOs['diagnostico']): OsRegistro['diagnostico'] {
  if (!d) return null;
  return {
    texto: d.texto,
    finalizado: d.finalizado,
    itens: d.itens
      .map((i) => ({
        tipo: i.tipo,
        id: (i.servicoId ?? i.pecaId)!,
        descricao: (i.servico ?? i.peca)!.descricao,
        quantidade: i.quantidade,
        valorUnitarioCentavos: i.servico?.valorCentavos ?? i.peca!.precoCentavos,
      }))
      .sort((a, b) => a.descricao.localeCompare(b.descricao, 'pt-BR')),
  };
}

function paraRegistro(linha: LinhaDeOs): OsRegistro {
  return {
    ...linha,
    diagnostico: paraDiagnostico(linha.diagnostico),
    orcamento: paraOrcamento(linha.orcamento),
  };
}

async function lerCatalogo(
  tx: Prisma.TransactionClient,
  pedidos: ItemPedido[],
): Promise<ItemDoCatalogo[]> {
  const ids = (tipo: string) => pedidos.filter((p) => p.tipo === tipo).map((p) => p.id);
  const servicos = await tx.servico.findMany({ where: { id: { in: ids('SERVICO') } } });
  const pecas = await tx.peca.findMany({ where: { id: { in: ids('PECA') } } });
  return [
    ...servicos.map((s) => ({ ...s, tipo: 'SERVICO' as const })),
    ...pecas.map((p) => ({ ...p, tipo: 'PECA' as const, valorCentavos: p.precoCentavos })),
  ];
}

async function lerOs(tx: Prisma.TransactionClient, id: string): Promise<LinhaDeOs> {
  return tx.ordemServico.findUniqueOrThrow({ where: { id }, include: COM_CLIENTE_E_VEICULO });
}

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
        return paraRegistro(os);
      }),

    diagnosticar: (g, validar) =>
      cliente().$transaction(async (tx) => {
        validar(await travarOs(tx, g.osId), await lerCatalogo(tx, g.itens));
        const dados = { texto: g.texto, finalizado: g.finalizar, mecanicoId: g.mecanicoId };
        const diagnostico = await tx.diagnostico.upsert({
          where: { osId: g.osId },
          create: { ...dados, osId: g.osId },
          update: dados,
        });
        await tx.itemDiagnostico.deleteMany({ where: { diagnosticoId: diagnostico.id } });
        await tx.itemDiagnostico.createMany({
          data: g.itens.map((i) => ({
            diagnosticoId: diagnostico.id,
            tipo: i.tipo,
            servicoId: i.tipo === 'SERVICO' ? i.id : null,
            pecaId: i.tipo === 'PECA' ? i.id : null,
            quantidade: i.quantidade,
          })),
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
        return paraRegistro(await lerOs(tx, g.osId));
      }),

    orcar: (osId, pedidos, montar) =>
      cliente().$transaction(async (tx) => {
        const estado = await travarOs(tx, osId);
        const atual = estado ? paraOrcamento((await lerOs(tx, osId)).orcamento) : null;
        const { itens, ...totais } = montar({
          estado,
          anteriores: atual?.itens ?? [],
          catalogo: await lerCatalogo(tx, pedidos),
        });
        const orcamento = await tx.orcamento.upsert({
          where: { osId },
          create: { osId, ...totais },
          update: totais,
        });
        await tx.itemOrcamento.deleteMany({ where: { orcamentoId: orcamento.id } });
        await tx.itemOrcamento.createMany({
          data: itens.map((i) => ({
            orcamentoId: orcamento.id,
            tipo: i.tipo,
            servicoId: i.tipo === 'SERVICO' ? i.id : null,
            pecaId: i.tipo === 'PECA' ? i.id : null,
            descricao: i.descricao,
            quantidade: i.quantidade,
            valorUnitarioCentavos: i.valorUnitarioCentavos,
          })),
        });
        return paraRegistro(await lerOs(tx, osId));
      }),

    confirmarOrcamento: (osId, usuarioId, agora, validar) =>
      cliente().$transaction(async (tx) => {
        const estado = await travarOs(tx, osId);
        const orcamento = await tx.orcamento.findUnique({
          where: { osId },
          include: { itens: true, autorizacoes: true },
        });
        validar({
          estado,
          orcamento: paraOrcamento(orcamento),
          autorizacoes: orcamento?.autorizacoes ?? [],
        });
        await tx.orcamento.update({ where: { osId }, data: { confirmadoEm: agora } });
        await tx.ordemServico.update({
          where: { id: osId },
          data: { status: 'AGUARDANDO_APROVACAO' },
        });
        await tx.historicoTransicao.create({
          data: {
            osId,
            de: 'DIAGNOSTICADA',
            para: 'AGUARDANDO_APROVACAO',
            usuarioId,
            criadoEm: agora,
          },
        });
        return paraRegistro(await lerOs(tx, osId));
      }),

    async buscarPorId(id) {
      const os = await cliente().ordemServico.findUnique({
        where: { id },
        include: COM_CLIENTE_E_VEICULO,
      });
      return os && paraRegistro(os);
    },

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
      return { itens: itens.map(paraRegistro), total };
    },
  };
}

export const repositorioPrisma = criarRepositorioPrisma(prisma);
