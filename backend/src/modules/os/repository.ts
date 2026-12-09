/**
 * Acesso ao banco do módulo de ordens de serviço. Único lugar do módulo que fala com o Prisma.
 */

import { prisma, type Prisma, type PrismaClient, type StatusOs } from '../../shared/db/prisma.js';
import { deslocamento, type Paginacao } from '../../shared/paginacao.js';
import type {
  Autorizacao,
  Complemento,
  ItemDoCatalogo,
  ItemDoOrcamento,
  ItemPedido,
  Orcamento,
  Solicitacao,
} from './orcamento.js';
import { solicitacaoVale } from './orcamento.js';
import { intervalo } from '../../shared/periodo.js';
import { transicao } from './transicoes.js';
import { totalAPagar, type NaoDevolvida, type Pagamento } from './fechamento.js';
import { criarAvisos } from '../avisos/index.js';
import { baixarSaldo, estornarSaldo } from '../pecas/index.js';
import { pecasAprovadas, type PecaAprovada, type PecaUsada } from './pecas-usadas.js';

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
  complementos?: Complemento[];
  observacoes?: { texto: string; autorNome: string; criadoEm: Date }[];
  pecasAprovadas?: PecaAprovada[];
  pecasUsadas?: PecaUsada[];
  totalAPagarCentavos?: number;
  pagamentos?: (Pagamento & { criadoEm: Date })[];
  motivoCancelamento?: string | null;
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
  numero?: number | undefined;
  cliente?: string | undefined;
  placa?: string | undefined;
  /** Dias de abertura (`AAAA-MM-DD`), inclusive. */
  de?: string | undefined;
  ate?: string | undefined;
}

export interface Transicao {
  de: StatusOs | null;
  para: StatusOs;
  usuarioNome: string;
  motivo: string | null;
  criadoEm: Date;
}

export interface SolicitacaoRegistro extends Solicitacao {
  id: string;
  osId: string;
  osNumero: number;
  atendenteNome: string;
  complementoNumero: number;
  criadoEm: Date;
  orcamento: Orcamento;
  /** O orçamento do pedido ainda pode mudar (OS e complemento no estado certo). */
  aberto: boolean;
}

export interface RespostaDoCliente {
  resultado: 'APROVADA' | 'RECUSADA';
  canal: 'BALCAO' | 'TELEFONE';
  totalCentavos: number;
  motivo?: string | undefined;
}

/** O que o complemento precisa saber, lido com a OS travada. */
export interface SituacaoDoComplemento {
  estado: StatusOs | null;
  complemento: Complemento | null;
  catalogo: ItemDoCatalogo[];
  autorizacoes: Autorizacao[];
}

export interface RepositorioOs {
  /** Leva a `CONCLUIDA` e avisa os atendentes. */
  concluir(
    osId: string,
    usuarioId: string,
    agora: Date,
    validar: (estado: StatusOs | null, temComplementoPendente: boolean) => void,
  ): Promise<OsRegistro>;
  /** Grava os pagamentos e leva a `ENTREGUE`, na mesma transação. */
  entregar(
    osId: string,
    pagamentos: Pagamento[],
    usuarioId: string,
    agora: Date,
    validar: (estado: StatusOs | null, totalCentavos: number) => void,
  ): Promise<OsRegistro>;
  /** Cancela, estorna as peças e devolve ao saldo as que não forem marcadas como aplicadas. */
  cancelar(
    osId: string,
    pedido: { motivo: string; naoDevolver: NaoDevolvida[] },
    usuarioId: string,
    agora: Date,
    validar: (estado: StatusOs | null, lancados: string[]) => void,
  ): Promise<OsRegistro>;
  /**
   * Lança a peça e baixa o saldo na mesma transação. Sem saldo, avisa o almoxarife e devolve
   * `null`: o aviso precisa ficar gravado.
   */
  lancarPeca(
    osId: string,
    lancamento: { pecaId: string; quantidade: number },
    usuarioId: string,
    agora: Date,
    validar: (estado: StatusOs | null, aprovadas: PecaAprovada[]) => PecaAprovada,
  ): Promise<OsRegistro | null>;
  /** Marca o lançamento como estornado e devolve o saldo. */
  estornarPeca(
    osId: string,
    pecaUsadaId: string,
    usuarioId: string,
    validar: (estado: StatusOs | null, lancamento: { estornada: boolean } | null) => void,
  ): Promise<OsRegistro>;
  anotar(
    osId: string,
    texto: string,
    usuarioId: string,
    agora: Date,
    validar: (estado: StatusOs | null) => void,
  ): Promise<OsRegistro>;
  iniciarExecucao(
    osId: string,
    usuarioId: string,
    agora: Date,
    validar: (estado: StatusOs | null) => void,
  ): Promise<OsRegistro>;
  /** Cria o complemento `PEDIDO` e avisa os atendentes. */
  pedirComplemento(
    osId: string,
    pedido: { texto: string; itens: ItemPedido[] },
    montar: (
      situacao: Pick<SituacaoDoComplemento, 'estado' | 'catalogo'> & { temPendente: boolean },
    ) => Orcamento,
  ): Promise<OsRegistro>;
  revisarComplemento(
    osId: string,
    complementoId: string,
    pedidos: ItemPedido[],
    montar: (situacao: SituacaoDoComplemento) => Orcamento,
  ): Promise<OsRegistro>;
  responderComplemento(
    osId: string,
    complementoId: string,
    resposta: RespostaDoCliente,
    usuarioId: string,
    agora: Date,
    validar: (situacao: SituacaoDoComplemento) => void,
  ): Promise<OsRegistro>;
  /** Registra a resposta e leva a OS a `APROVADA` ou `CANCELADA`, com histórico. */
  responderOrcamento(
    osId: string,
    resposta: RespostaDoCliente,
    usuarioId: string,
    agora: Date,
    validar: (estado: StatusOs | null, totalCentavos: number | null) => void,
  ): Promise<OsRegistro>;
  /** Reabre o orçamento: a OS volta a `DIAGNOSTICADA`. */
  revisarOrcamento(
    osId: string,
    usuarioId: string,
    agora: Date,
    validar: (estado: StatusOs | null) => void,
  ): Promise<OsRegistro>;
  /** Cria o pedido `PENDENTE` e avisa os gerentes. */
  solicitarDesconto(
    osId: string,
    atendenteId: string,
    validar: (
      situacao: SituacaoDaConfirmacao & { pedidos: Solicitacao[]; pendente: boolean },
    ) => void,
    complementoId?: string,
  ): Promise<OsRegistro>;
  listarSolicitacoes(
    paginacao: Paginacao,
  ): Promise<{ itens: SolicitacaoRegistro[]; total: number }>;
  /** Grava a decisão, ajusta o desconto quando aprovado e avisa o atendente. */
  decidirDesconto(
    solicitacaoId: string,
    gerenteId: string,
    agora: Date,
    decidir: (pedido: SolicitacaoRegistro | null) => number | null,
  ): Promise<SolicitacaoRegistro>;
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
  historico(osId: string): Promise<Transicao[]>;
}

const COM_CLIENTE_E_VEICULO = {
  cliente: { select: { id: true, nome: true, documento: true, telefone: true } },
  veiculo: { select: { id: true, placa: true, marca: true, modelo: true } },
  diagnostico: { include: { itens: { include: { servico: true, peca: true } } } },
  orcamentos: {
    orderBy: { numero: 'asc' },
    include: {
      itens: { orderBy: [{ tipo: 'asc' }, { descricao: 'asc' }] },
      autorizacoes: { orderBy: { criadoEm: 'desc' } },
    },
  },
  observacoes: { orderBy: { criadoEm: 'asc' }, include: { usuario: { select: { nome: true } } } },
  pagamentos: { orderBy: { criadoEm: 'asc' } },
  pecasUsadas: {
    where: { estornada: false },
    orderBy: { criadoEm: 'asc' },
    include: { peca: { select: { descricao: true } }, mecanico: { select: { nome: true } } },
  },
} satisfies Prisma.OrdemServicoInclude;

type LinhaDeOs = Prisma.OrdemServicoGetPayload<{ include: typeof COM_CLIENTE_E_VEICULO }>;

type LinhaDeOrcamento = {
  subtotalCentavos: number;
  descontoCentavos: number;
  totalCentavos: number;
  itens: LinhaDeOs['orcamentos'][number]['itens'];
  autorizacoes?: LinhaDeOs['orcamentos'][number]['autorizacoes'];
};

function paraOrcamento(o: LinhaDeOrcamento | null): Orcamento | null {
  if (!o) return null;
  const orcamento: Orcamento = {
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
  const vigente = o.autorizacoes?.find((a) => solicitacaoVale(a, orcamento));
  return {
    ...orcamento,
    autorizacao: vigente
      ? {
          status: vigente.status,
          descontoSolicitadoCentavos: vigente.descontoSolicitadoCentavos,
          descontoAutorizadoCentavos: vigente.descontoAutorizadoCentavos,
        }
      : null,
  };
}

async function registrarResposta(
  tx: Prisma.TransactionClient,
  osId: string,
  orcamentoId: string,
  { resultado, canal, motivo }: RespostaDoCliente,
  usuarioId: string,
  criadoEm: Date,
) {
  await tx.aprovacao.create({
    data: { osId, orcamentoId, resultado, canal, motivo: motivo ?? null, usuarioId, criadoEm },
  });
}

const COM_ORCAMENTO_E_OS = {
  orcamento: { include: { itens: true, os: true } },
  atendente: { select: { nome: true } },
} satisfies Prisma.AutorizacaoDescontoInclude;

function paraSolicitacao(
  a: Prisma.AutorizacaoDescontoGetPayload<{ include: typeof COM_ORCAMENTO_E_OS }>,
): SolicitacaoRegistro {
  return {
    ...a,
    osId: a.orcamento.osId,
    osNumero: a.orcamento.os.numero,
    aberto:
      a.orcamento.numero === 0
        ? a.orcamento.os.status === 'DIAGNOSTICADA'
        : a.orcamento.situacao === 'PEDIDO' && a.orcamento.os.status === 'EM_EXECUCAO',
    atendenteNome: a.atendente.nome,
    complementoNumero: a.orcamento.numero,
    orcamento: paraOrcamento(a.orcamento)!,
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
    orcamento: paraOrcamento(principal(linha)),
    complementos: linha.orcamentos.filter((o) => o.numero > 0).map((o) => paraComplemento(o)!),
    observacoes: linha.observacoes.map((o) => ({
      texto: o.texto,
      autorNome: o.usuario.nome,
      criadoEm: o.criadoEm,
    })),
    pecasAprovadas: aprovadasDe(linha),
    totalAPagarCentavos: totalAPagar(
      principal(linha),
      linha.orcamentos
        .filter((o) => o.numero > 0)
        .map((o) => ({ situacao: o.situacao!, totalCentavos: o.totalCentavos })),
    ),
    pagamentos: linha.pagamentos.map((p) => ({
      forma: p.forma,
      valorCentavos: p.valorCentavos,
      criadoEm: p.criadoEm,
    })),
    pecasUsadas: linha.pecasUsadas.map((u) => ({
      id: u.id,
      pecaId: u.pecaId,
      descricao: u.peca.descricao,
      quantidade: u.quantidade,
      valorUnitarioCentavos: u.valorUnitarioCentavos,
      mecanicoNome: u.mecanico.nome,
      criadoEm: u.criadoEm,
    })),
  };
}

function aprovadasDe(linha: LinhaDeOs) {
  const aprovados = linha.orcamentos.filter((o) => o.numero === 0 || o.situacao === 'APROVADO');
  const itens = aprovados.flatMap((o) => paraOrcamento(o)!.itens);
  return pecasAprovadas(itens, linha.pecasUsadas);
}

function principal(linha: LinhaDeOs) {
  return linha.orcamentos.find((o) => o.numero === 0) ?? null;
}

function paraComplemento(o: LinhaDeOs['orcamentos'][number] | null): Complemento | null {
  if (!o) return null;
  return {
    ...paraOrcamento(o)!,
    id: o.id,
    numero: o.numero,
    situacao: o.situacao!,
    pedido: o.pedido ?? '',
  };
}

const COM_ITENS = {
  itens: true,
  autorizacoes: { orderBy: { criadoEm: 'desc' } },
} satisfies Prisma.OrcamentoInclude;

async function lerComplemento(
  tx: Prisma.TransactionClient,
  osId: string,
  id: string,
): Promise<Complemento | null> {
  return paraComplemento(
    await tx.orcamento.findFirst({
      where: { id, osId, numero: { gt: 0 } },
      include: COM_ITENS,
    }),
  );
}

async function gravarItens(
  tx: Prisma.TransactionClient,
  orcamentoId: string,
  itens: ItemDoOrcamento[],
): Promise<void> {
  await tx.itemOrcamento.deleteMany({ where: { orcamentoId } });
  await tx.itemOrcamento.createMany({
    data: itens.map((i) => ({
      orcamentoId,
      tipo: i.tipo,
      servicoId: i.tipo === 'SERVICO' ? i.id : null,
      pecaId: i.tipo === 'PECA' ? i.id : null,
      descricao: i.descricao,
      quantidade: i.quantidade,
      valorUnitarioCentavos: i.valorUnitarioCentavos,
    })),
  });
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

/** Muda o estado e grava a linha do histórico, sempre juntos. */
async function mudarEstado(
  tx: Prisma.TransactionClient,
  osId: string,
  de: StatusOs,
  para: StatusOs,
  usuarioId: string,
  agora: Date,
  extra: Prisma.OrdemServicoUncheckedUpdateInput = {},
  motivo?: string,
): Promise<void> {
  const passo = transicao(de, para);
  await tx.ordemServico.update({ where: { id: osId }, data: { status: para, ...extra } });
  await tx.historicoTransicao.create({
    data: { osId, ...passo, usuarioId, criadoEm: agora, motivo: motivo ?? null },
  });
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
          await mudarEstado(tx, g.osId, 'ABERTA', 'DIAGNOSTICADA', g.mecanicoId, g.agora, {
            mecanicoId: g.mecanicoId,
          });
        }
        return paraRegistro(await lerOs(tx, g.osId));
      }),

    orcar: (osId, pedidos, montar) =>
      cliente().$transaction(async (tx) => {
        const estado = await travarOs(tx, osId);
        const atual = estado ? paraOrcamento(principal(await lerOs(tx, osId))) : null;
        const { itens, ...totais } = montar({
          estado,
          anteriores: atual?.itens ?? [],
          catalogo: await lerCatalogo(tx, pedidos),
        });
        const orcamento = await tx.orcamento.upsert({
          where: { osId_numero: { osId, numero: 0 } },
          create: { osId, ...totais },
          update: totais,
        });
        await gravarItens(tx, orcamento.id, itens);
        return paraRegistro(await lerOs(tx, osId));
      }),

    solicitarDesconto: (osId, atendenteId, validar, complementoId) =>
      cliente().$transaction(async (tx) => {
        const estado = await travarOs(tx, osId);
        const linha = await tx.orcamento.findFirst({
          where: complementoId
            ? { id: complementoId, osId, numero: { gt: 0 } }
            : { osId, numero: 0 },
          include: { itens: true, autorizacoes: true },
        });
        const orcamento = paraOrcamento(linha);
        const pedidos = linha?.autorizacoes ?? [];
        const pendente = linha?.situacao === 'PEDIDO';
        validar({ estado, orcamento, autorizacoes: pedidos, pedidos, pendente });
        await tx.autorizacaoDesconto.create({
          data: {
            orcamentoId: linha!.id,
            atendenteId,
            subtotalCentavosRef: linha!.subtotalCentavos,
            descontoSolicitadoCentavos: linha!.descontoCentavos,
          },
        });
        await criarAvisos(tx, { tipo: 'DESCONTO_PENDENTE', osId }, { perfil: 'GERENTE' });
        return paraRegistro(await lerOs(tx, osId));
      }),

    async listarSolicitacoes(paginacao) {
      const [itens, total] = await cliente().$transaction([
        cliente().autorizacaoDesconto.findMany({
          include: COM_ORCAMENTO_E_OS,
          // PENDENTE é o primeiro valor do enum: as pendentes vêm antes.
          orderBy: [{ status: 'asc' }, { criadoEm: 'desc' }],
          skip: deslocamento(paginacao),
          take: paginacao.limite,
        }),
        cliente().autorizacaoDesconto.count(),
      ]);
      return { itens: itens.map(paraSolicitacao), total };
    },

    decidirDesconto: (id, gerenteId, agora, decidir) =>
      cliente().$transaction(async (tx) => {
        const alvo = await tx.autorizacaoDesconto.findUnique({
          where: { id },
          select: { orcamento: { select: { osId: true } } },
        });
        if (alvo) await travarOs(tx, alvo.orcamento.osId);
        const linha = alvo
          ? await tx.autorizacaoDesconto.findUnique({ where: { id }, include: COM_ORCAMENTO_E_OS })
          : null;
        const autorizado = decidir(linha && paraSolicitacao(linha));
        const pedido = linha!;
        await tx.autorizacaoDesconto.update({
          where: { id },
          data: {
            status: autorizado === null ? 'RECUSADA' : 'APROVADA',
            descontoAutorizadoCentavos: autorizado,
            gerenteId,
            decididoEm: agora,
          },
        });
        if (autorizado !== null) {
          await tx.orcamento.update({
            where: { id: pedido.orcamentoId },
            data: {
              descontoCentavos: autorizado,
              totalCentavos: pedido.orcamento.subtotalCentavos - autorizado,
            },
          });
        }
        await criarAvisos(
          tx,
          { tipo: 'DESCONTO_DECIDIDO', osId: pedido.orcamento.osId },
          { usuarioId: pedido.atendenteId },
        );
        return paraSolicitacao(
          await tx.autorizacaoDesconto.findUniqueOrThrow({
            where: { id },
            include: COM_ORCAMENTO_E_OS,
          }),
        );
      }),

    responderOrcamento: (osId, resposta, usuarioId, agora, validar) =>
      cliente().$transaction(async (tx) => {
        const estado = await travarOs(tx, osId);
        const principal = await tx.orcamento.findUnique({
          where: { osId_numero: { osId, numero: 0 } },
        });
        validar(estado, principal?.totalCentavos ?? null);
        await registrarResposta(tx, osId, principal!.id, resposta, usuarioId, agora);
        const para = resposta.resultado === 'APROVADA' ? 'APROVADA' : 'CANCELADA';
        await mudarEstado(tx, osId, 'AGUARDANDO_APROVACAO', para, usuarioId, agora);
        return paraRegistro(await lerOs(tx, osId));
      }),

    revisarOrcamento: (osId, usuarioId, agora, validar) =>
      cliente().$transaction(async (tx) => {
        validar(await travarOs(tx, osId));
        await tx.orcamento.update({
          where: { osId_numero: { osId, numero: 0 } },
          data: { confirmadoEm: null },
        });
        await mudarEstado(tx, osId, 'AGUARDANDO_APROVACAO', 'DIAGNOSTICADA', usuarioId, agora);
        return paraRegistro(await lerOs(tx, osId));
      }),

    lancarPeca: (osId, { pecaId, quantidade }, usuarioId, agora, validar) =>
      cliente().$transaction(async (tx) => {
        const estado = await travarOs(tx, osId);
        const aprovadas = estado ? aprovadasDe(await lerOs(tx, osId)) : [];
        const { valorUnitarioCentavos } = validar(estado, aprovadas);
        if (!(await baixarSaldo(tx, { pecaId, quantidade, osId, usuarioId }))) {
          await criarAvisos(
            tx,
            { tipo: 'SALDO_INSUFICIENTE', osId, pecaId },
            { perfil: 'ALMOXARIFE' },
          );
          return null;
        }
        await tx.pecaUsada.create({
          data: {
            osId,
            pecaId,
            quantidade,
            valorUnitarioCentavos,
            mecanicoId: usuarioId,
            criadoEm: agora,
          },
        });
        return paraRegistro(await lerOs(tx, osId));
      }),

    estornarPeca: (osId, pecaUsadaId, usuarioId, validar) =>
      cliente().$transaction(async (tx) => {
        const estado = await travarOs(tx, osId);
        const lancamento = await tx.pecaUsada.findFirst({ where: { id: pecaUsadaId, osId } });
        validar(estado, lancamento);
        const { pecaId, quantidade } = lancamento!;
        await tx.pecaUsada.update({
          where: { id: pecaUsadaId },
          data: { estornada: true, devolvida: true },
        });
        await estornarSaldo(tx, { pecaId, quantidade, osId, usuarioId });
        return paraRegistro(await lerOs(tx, osId));
      }),

    concluir: (osId, usuarioId, agora, validar) =>
      cliente().$transaction(async (tx) => {
        const estado = await travarOs(tx, osId);
        const pendentes = await tx.orcamento.count({ where: { osId, situacao: 'PEDIDO' } });
        validar(estado, pendentes > 0);
        await mudarEstado(tx, osId, 'EM_EXECUCAO', 'CONCLUIDA', usuarioId, agora, {
          concluidaEm: agora,
        });
        await criarAvisos(tx, { tipo: 'OS_CONCLUIDA', osId }, { perfil: 'ATENDENTE' });
        return paraRegistro(await lerOs(tx, osId));
      }),

    entregar: (osId, pagamentos, usuarioId, agora, validar) =>
      cliente().$transaction(async (tx) => {
        const estado = await travarOs(tx, osId);
        const total = estado ? paraRegistro(await lerOs(tx, osId)).totalAPagarCentavos! : 0;
        validar(estado, total);
        await tx.pagamento.createMany({
          data: pagamentos.map((p) => ({ ...p, osId, usuarioId, criadoEm: agora })),
        });
        await mudarEstado(tx, osId, 'CONCLUIDA', 'ENTREGUE', usuarioId, agora, {
          entregueEm: agora,
          entreguePorId: usuarioId,
        });
        return paraRegistro(await lerOs(tx, osId));
      }),

    cancelar: (osId, { motivo, naoDevolver }, usuarioId, agora, validar) =>
      cliente().$transaction(async (tx) => {
        const estado = await travarOs(tx, osId);
        // Ordem fixa das peças: dois cancelamentos não se travam um ao outro.
        const usadas = await tx.pecaUsada.findMany({
          where: { osId, estornada: false },
          orderBy: { pecaId: 'asc' },
        });
        validar(
          estado,
          usadas.map((u) => u.id),
        );
        for (const u of usadas) {
          const retida = naoDevolver.find((n) => n.pecaUsadaId === u.id);
          await tx.pecaUsada.update({
            where: { id: u.id },
            data: {
              estornada: true,
              devolvida: !retida,
              motivoNaoDevolucao: retida?.motivo ?? null,
            },
          });
          if (!retida) {
            const { pecaId, quantidade } = u;
            await estornarSaldo(tx, { pecaId, quantidade, osId, usuarioId });
          }
        }
        await mudarEstado(
          tx,
          osId,
          estado!,
          'CANCELADA',
          usuarioId,
          agora,
          { motivoCancelamento: motivo },
          motivo,
        );
        return paraRegistro(await lerOs(tx, osId));
      }),

    anotar: (osId, texto, usuarioId, agora, validar) =>
      cliente().$transaction(async (tx) => {
        validar(await travarOs(tx, osId));
        await tx.observacao.create({ data: { osId, texto, usuarioId, criadoEm: agora } });
        return paraRegistro(await lerOs(tx, osId));
      }),

    iniciarExecucao: (osId, usuarioId, agora, validar) =>
      cliente().$transaction(async (tx) => {
        validar(await travarOs(tx, osId));
        await mudarEstado(tx, osId, 'APROVADA', 'EM_EXECUCAO', usuarioId, agora, {
          mecanicoId: usuarioId,
          iniciadaEm: agora,
        });
        return paraRegistro(await lerOs(tx, osId));
      }),

    pedirComplemento: (osId, pedido, montar) =>
      cliente().$transaction(async (tx) => {
        const estado = await travarOs(tx, osId);
        const anteriores = await tx.orcamento.findMany({ where: { osId } });
        const { itens, ...totais } = montar({
          estado,
          catalogo: await lerCatalogo(tx, pedido.itens),
          temPendente: anteriores.some((o) => o.situacao === 'PEDIDO'),
        });
        const novo = await tx.orcamento.create({
          data: {
            osId,
            ...totais,
            numero: Math.max(0, ...anteriores.map((o) => o.numero)) + 1,
            situacao: 'PEDIDO',
            pedido: pedido.texto,
          },
        });
        await gravarItens(tx, novo.id, itens);
        await criarAvisos(tx, { tipo: 'COMPLEMENTO_PEDIDO', osId }, { perfil: 'ATENDENTE' });
        return paraRegistro(await lerOs(tx, osId));
      }),

    revisarComplemento: (osId, complementoId, pedidos, montar) =>
      cliente().$transaction(async (tx) => {
        const estado = await travarOs(tx, osId);
        const { itens, ...totais } = montar({
          estado,
          complemento: await lerComplemento(tx, osId, complementoId),
          catalogo: await lerCatalogo(tx, pedidos),
          autorizacoes: [],
        });
        await tx.orcamento.update({ where: { id: complementoId }, data: totais });
        await gravarItens(tx, complementoId, itens);
        return paraRegistro(await lerOs(tx, osId));
      }),

    responderComplemento: (osId, complementoId, resposta, usuarioId, agora, validar) =>
      cliente().$transaction(async (tx) => {
        const estado = await travarOs(tx, osId);
        validar({
          estado,
          complemento: await lerComplemento(tx, osId, complementoId),
          catalogo: [],
          autorizacoes: await tx.autorizacaoDesconto.findMany({
            where: { orcamentoId: complementoId },
          }),
        });
        const aprovado = resposta.resultado === 'APROVADA';
        await tx.orcamento.update({
          where: { id: complementoId },
          data: {
            situacao: aprovado ? 'APROVADO' : 'RECUSADO',
            confirmadoEm: aprovado ? agora : null,
          },
        });
        await registrarResposta(tx, osId, complementoId, resposta, usuarioId, agora);
        return paraRegistro(await lerOs(tx, osId));
      }),

    confirmarOrcamento: (osId, usuarioId, agora, validar) =>
      cliente().$transaction(async (tx) => {
        const estado = await travarOs(tx, osId);
        const orcamento = await tx.orcamento.findUnique({
          where: { osId_numero: { osId, numero: 0 } },
          include: { itens: true, autorizacoes: true },
        });
        validar({
          estado,
          orcamento: paraOrcamento(orcamento),
          autorizacoes: orcamento?.autorizacoes ?? [],
        });
        await tx.orcamento.update({
          where: { osId_numero: { osId, numero: 0 } },
          data: { confirmadoEm: agora },
        });
        await mudarEstado(tx, osId, 'DIAGNOSTICADA', 'AGUARDANDO_APROVACAO', usuarioId, agora);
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
      const { estados, numero, cliente: nome, placa, de, ate } = filtros;
      const where: Prisma.OrdemServicoWhereInput = {
        ...(estados ? { status: { in: estados } } : {}),
        ...(numero ? { numero } : {}),
        ...(nome ? { cliente: { nome: { contains: nome, mode: 'insensitive' } } } : {}),
        ...(placa
          ? { veiculo: { placa: { contains: placa.replace(/[^a-z0-9]/gi, '').toUpperCase() } } }
          : {}),
        ...(de || ate ? { abertaEm: intervalo(de, ate) } : {}),
      };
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

    async historico(osId) {
      const linhas = await cliente().historicoTransicao.findMany({
        where: { osId },
        include: { usuario: { select: { nome: true } } },
        orderBy: { criadoEm: 'asc' },
      });
      return linhas.map(({ de, para, motivo, criadoEm, usuario }) => ({
        de,
        para,
        motivo,
        criadoEm,
        usuarioNome: usuario.nome,
      }));
    },
  };
}

export const repositorioPrisma = criarRepositorioPrisma(prisma);
