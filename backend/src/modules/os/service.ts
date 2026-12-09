/**
 * Regras do módulo de ordens de serviço (UC07 e a lista simples).
 *
 * A OS nasce `ABERTA` (RN01) e cada veículo tem no máximo uma OS ativa. Cliente ou veículo inativo
 * não abre OS. O mecânico enxerga só a fila da sua etapa, sem documento e telefone do cliente.
 */

import type { Papel, StatusOs } from '../../shared/db/prisma.js';
import { NaoEncontrado, RegraDeNegocio } from '../../shared/errors/app-error.js';
import { paginaDe, type Paginacao } from '../../shared/paginacao.js';
import {
  exigirPendente,
  montarOrcamento,
  solicitacaoVale,
  validarConfirmacao,
  validarDecisao,
  validarSolicitacao,
  type Decisao,
  type ItemPedido,
} from './orcamento.js';
import type {
  FiltrosOs,
  OsRegistro,
  RepositorioOs,
  RespostaDoCliente,
  SolicitacaoRegistro,
  ValidacaoDeAbertura,
} from './repository.js';
import { exigirCancelavel, exigirEstado } from './transicoes.js';
import { exigirAprovada } from './pecas-usadas.js';
import {
  exigirLancamentos,
  exigirSomaIgual,
  type NaoDevolvida,
  type Pagamento,
} from './fechamento.js';

const FILA_DO_MECANICO: StatusOs[] = ['ABERTA', 'APROVADA', 'EM_EXECUCAO'];

function paraResumo(os: OsRegistro) {
  return {
    id: os.id,
    numero: os.numero,
    status: os.status,
    abertaEm: os.abertaEm.toISOString(),
    cliente: { id: os.cliente.id, nome: os.cliente.nome },
    veiculo: os.veiculo,
  };
}

function paraDetalhe(os: OsRegistro, perfil: Papel) {
  return {
    ...paraResumo(os),
    queixa: os.queixa,
    // O rascunho é trabalho do mecânico: os outros perfis só veem o diagnóstico finalizado.
    diagnostico:
      os.diagnostico && (os.diagnostico.finalizado || perfil === 'MECANICO')
        ? os.diagnostico
        : null,
    orcamento: os.orcamento ?? null,
    complementos: os.complementos ?? [],
    observacoes: (os.observacoes ?? []).map((o) => ({
      ...o,
      criadoEm: o.criadoEm.toISOString(),
    })),
    pecasAprovadas: os.pecasAprovadas ?? [],
    totalAPagarCentavos: os.totalAPagarCentavos ?? 0,
    // O mecânico não vê o que foi pago.
    pagamentos:
      perfil === 'MECANICO'
        ? []
        : (os.pagamentos ?? []).map((p) => ({ ...p, criadoEm: p.criadoEm.toISOString() })),
    motivoCancelamento: os.motivoCancelamento ?? null,
    pecasUsadas: (os.pecasUsadas ?? []).map((u) => ({
      ...u,
      criadoEm: u.criadoEm.toISOString(),
    })),
    quilometragemEntrada: os.quilometragemEntrada,
    cliente:
      perfil === 'MECANICO' ? { id: os.cliente.id, nome: os.cliente.nome } : { ...os.cliente },
  };
}

function validarAbertura(clienteId: string): ValidacaoDeAbertura {
  return ({ cliente, veiculo, osAtiva }) => {
    if (!cliente) throw new NaoEncontrado('Cliente');
    if (!veiculo || veiculo.clienteId !== clienteId) throw new NaoEncontrado('Veículo');
    if (!cliente.ativo) {
      throw new RegraDeNegocio('cliente_inativo', 'O cliente está inativo. Reative-o antes.');
    }
    if (!veiculo.ativo) {
      throw new RegraDeNegocio('veiculo_inativo', 'O veículo está inativo. Reative-o antes.');
    }
    if (osAtiva) {
      throw new RegraDeNegocio(
        'veiculo_com_os_ativa',
        `Este veículo já tem a OS ${osAtiva.numero} em andamento`,
        { existente: { id: osAtiva.id, numero: osAtiva.numero, status: osAtiva.status } },
      );
    }
  };
}

export interface DependenciasOs {
  repo: RepositorioOs;
  /** Relógio injetável (R15). */
  agora: () => Date;
}

/** Impede responder por um valor que outra pessoa já mudou. */
function exigirTotalVisto(resposta: RespostaDoCliente, atual: number | null) {
  if (resposta.totalCentavos !== atual) {
    throw new RegraDeNegocio(
      'orcamento_alterado',
      'O orçamento mudou. Confira o novo total com o cliente.',
    );
  }
}

function paraSolicitacaoResposta(s: SolicitacaoRegistro) {
  return {
    id: s.id,
    osId: s.osId,
    osNumero: s.osNumero,
    atendenteNome: s.atendenteNome,
    complementoNumero: s.complementoNumero,
    status: s.status as 'PENDENTE' | 'APROVADA' | 'RECUSADA',
    subtotalCentavos: s.subtotalCentavosRef,
    descontoSolicitadoCentavos: s.descontoSolicitadoCentavos,
    descontoAutorizadoCentavos: s.descontoAutorizadoCentavos,
    /** Pedido pendente que o gerente ainda pode decidir. */
    decidivel: s.status === 'PENDENTE' && s.aberto && solicitacaoVale(s, s.orcamento),
    criadoEm: s.criadoEm.toISOString(),
  };
}

export function criarServicoOs({ repo, agora }: DependenciasOs) {
  async function diagnosticar(
    osId: string,
    { texto, itens = [] }: { texto: string; itens?: ItemPedido[] },
    mecanicoId: string,
    finalizar: boolean,
  ) {
    const os = await repo.diagnosticar(
      { osId, texto, itens, mecanicoId, finalizar, agora: agora() },
      (estado, catalogo) => {
        if (!estado) throw new NaoEncontrado('Ordem de serviço');
        // O rascunho vale nas mesmas condições do registro final.
        exigirEstado(estado, 'ABERTA');
        // Item indicado precisa existir e estar ativo, como no orçamento.
        montarOrcamento(itens, 0, [], catalogo);
      },
    );
    return paraDetalhe(os, 'MECANICO');
  }

  /** O orçamento só se monta e se confirma com a OS `DIAGNOSTICADA`. */
  function exigirDiagnosticada(estado: StatusOs | null) {
    if (!estado) throw new NaoEncontrado('Ordem de serviço');
    exigirEstado(estado, 'DIAGNOSTICADA');
  }

  function exigirExecucao(estado: StatusOs | null) {
    if (!estado) throw new NaoEncontrado('Ordem de serviço');
    exigirEstado(estado, 'EM_EXECUCAO');
  }

  return {
    diagnosticar,

    async iniciarExecucao(osId: string, mecanicoId: string) {
      const os = await repo.iniciarExecucao(osId, mecanicoId, agora(), (estado) => {
        if (!estado) throw new NaoEncontrado('Ordem de serviço');
        exigirEstado(estado, 'APROVADA');
      });
      return paraDetalhe(os, 'MECANICO');
    },

    async lancarPeca(
      osId: string,
      lancamento: { pecaId: string; quantidade: number },
      mecanicoId: string,
    ) {
      const os = await repo.lancarPeca(
        osId,
        lancamento,
        mecanicoId,
        agora(),
        (estado, aprovadas) => {
          exigirExecucao(estado);
          return exigirAprovada(aprovadas, lancamento.pecaId, lancamento.quantidade);
        },
      );
      if (!os) {
        throw new RegraDeNegocio(
          'saldo_insuficiente',
          'Não há saldo desta peça. O almoxarife foi avisado.',
        );
      }
      return paraDetalhe(os, 'MECANICO');
    },

    async estornarPeca(osId: string, pecaUsadaId: string, mecanicoId: string) {
      const os = await repo.estornarPeca(osId, pecaUsadaId, mecanicoId, (estado, lancamento) => {
        exigirExecucao(estado);
        if (!lancamento) throw new NaoEncontrado('Lançamento');
        if (lancamento.estornada) {
          throw new RegraDeNegocio('lancamento_ja_estornado', 'Este lançamento já foi removido');
        }
      });
      return paraDetalhe(os, 'MECANICO');
    },

    async concluir(osId: string, mecanicoId: string) {
      const os = await repo.concluir(osId, mecanicoId, agora(), (estado, pendente) => {
        exigirExecucao(estado);
        if (pendente) {
          throw new RegraDeNegocio(
            'complemento_pendente',
            'Há um orçamento complementar aguardando resposta',
          );
        }
      });
      return paraDetalhe(os, 'MECANICO');
    },

    async entregar(osId: string, pagamentos: Pagamento[], atendenteId: string) {
      const os = await repo.entregar(osId, pagamentos, atendenteId, agora(), (estado, total) => {
        if (!estado) throw new NaoEncontrado('Ordem de serviço');
        exigirEstado(estado, 'CONCLUIDA');
        exigirSomaIgual(pagamentos, total);
      });
      return paraDetalhe(os, 'ATENDENTE');
    },

    async cancelar(
      osId: string,
      pedido: { motivo: string; naoDevolver: NaoDevolvida[] },
      usuario: { id: string; perfil: Papel },
    ) {
      const os = await repo.cancelar(osId, pedido, usuario.id, agora(), (estado, lancados) => {
        if (!estado) throw new NaoEncontrado('Ordem de serviço');
        exigirCancelavel(estado);
        exigirLancamentos(pedido.naoDevolver, lancados);
      });
      return paraDetalhe(os, usuario.perfil);
    },

    async anotar(osId: string, texto: string, mecanicoId: string) {
      const os = await repo.anotar(osId, texto, mecanicoId, agora(), exigirExecucao);
      return paraDetalhe(os, 'MECANICO');
    },

    async pedirComplemento(osId: string, pedido: { texto: string; itens: ItemPedido[] }) {
      const os = await repo.pedirComplemento(osId, pedido, ({ estado, catalogo, temPendente }) => {
        exigirExecucao(estado);
        if (temPendente) {
          throw new RegraDeNegocio(
            'complemento_pendente',
            'Já há um orçamento complementar aguardando resposta',
          );
        }
        return montarOrcamento(pedido.itens, 0, [], catalogo);
      });
      return paraDetalhe(os, 'MECANICO');
    },

    async revisarComplemento(
      osId: string,
      complementoId: string,
      dados: { itens: ItemPedido[]; descontoCentavos: number },
      perfil: Papel,
    ) {
      const os = await repo.revisarComplemento(
        osId,
        complementoId,
        dados.itens,
        ({ estado, complemento, catalogo }) => {
          exigirExecucao(estado);
          const { itens } = exigirPendente(complemento);
          return montarOrcamento(dados.itens, dados.descontoCentavos, itens, catalogo);
        },
      );
      return paraDetalhe(os, perfil);
    },

    async responderComplemento(
      osId: string,
      complementoId: string,
      resposta: RespostaDoCliente,
      usuario: { id: string; perfil: Papel },
    ) {
      const os = await repo.responderComplemento(
        osId,
        complementoId,
        resposta,
        usuario.id,
        agora(),
        ({ estado, complemento, autorizacoes }) => {
          exigirExecucao(estado);
          const pendente = exigirPendente(complemento);
          exigirTotalVisto(resposta, pendente.totalCentavos);
          // Só a aprovação precisa do desconto autorizado: recusar sempre pode.
          if (resposta.resultado === 'APROVADA') validarConfirmacao(pendente, autorizacoes);
        },
      );
      return paraDetalhe(os, usuario.perfil);
    },

    async orcar(
      osId: string,
      dados: { itens: ItemPedido[]; descontoCentavos: number },
      perfil: Papel,
    ) {
      const os = await repo.orcar(osId, dados.itens, ({ estado, anteriores, catalogo }) => {
        exigirDiagnosticada(estado);
        return montarOrcamento(dados.itens, dados.descontoCentavos, anteriores, catalogo);
      });
      return paraDetalhe(os, perfil);
    },

    async responderOrcamento(
      osId: string,
      resposta: RespostaDoCliente,
      usuario: { id: string; perfil: Papel },
    ) {
      const os = await repo.responderOrcamento(
        osId,
        resposta,
        usuario.id,
        agora(),
        (estado, totalCentavos) => {
          if (!estado) throw new NaoEncontrado('Ordem de serviço');
          exigirEstado(estado, 'AGUARDANDO_APROVACAO');
          exigirTotalVisto(resposta, totalCentavos);
        },
      );
      return paraDetalhe(os, usuario.perfil);
    },

    async revisarOrcamento(osId: string, usuario: { id: string; perfil: Papel }) {
      const os = await repo.revisarOrcamento(osId, usuario.id, agora(), (estado) => {
        if (!estado) throw new NaoEncontrado('Ordem de serviço');
        exigirEstado(estado, 'AGUARDANDO_APROVACAO');
      });
      return paraDetalhe(os, usuario.perfil);
    },

    async solicitarDesconto(
      osId: string,
      usuario: { id: string; perfil: Papel },
      complementoId?: string,
    ) {
      const os = await repo.solicitarDesconto(
        osId,
        usuario.id,
        ({ estado, orcamento, pedidos, pendente }) => {
          if (complementoId) {
            exigirExecucao(estado);
            if (!pendente) throw new NaoEncontrado('Orçamento complementar pendente');
          } else {
            exigirDiagnosticada(estado);
          }
          validarSolicitacao(orcamento, pedidos);
        },
        complementoId,
      );
      return paraDetalhe(os, usuario.perfil);
    },

    async listarSolicitacoes(paginacao: Paginacao) {
      const { itens, total } = await repo.listarSolicitacoes(paginacao);
      return paginaDe(itens.map(paraSolicitacaoResposta), total, paginacao);
    },

    async decidirDesconto(id: string, gerenteId: string, decisao: Decisao) {
      const decidida = await repo.decidirDesconto(id, gerenteId, agora(), (pedido) => {
        if (!pedido) throw new NaoEncontrado('Pedido de desconto');
        if (!pedido.aberto) {
          throw new RegraDeNegocio('estado_invalido', 'Este orçamento já não pode ser alterado');
        }
        return validarDecisao(decisao, pedido, pedido.orcamento);
      });
      return paraSolicitacaoResposta(decidida);
    },

    async confirmarOrcamento(osId: string, usuario: { id: string; perfil: Papel }) {
      const os = await repo.confirmarOrcamento(
        osId,
        usuario.id,
        agora(),
        ({ estado, orcamento, autorizacoes }) => {
          exigirDiagnosticada(estado);
          validarConfirmacao(orcamento, autorizacoes);
        },
      );
      return paraDetalhe(os, usuario.perfil);
    },

    async abrir(
      dados: {
        clienteId: string;
        veiculoId: string;
        queixa: string;
        quilometragemEntrada: number;
      },
      usuario: { id: string; perfil: Papel },
    ) {
      const os = await repo.abrir(
        { ...dados, usuarioId: usuario.id, abertaEm: agora() },
        validarAbertura(dados.clienteId),
      );
      return paraDetalhe(os, usuario.perfil);
    },

    async listar(consulta: FiltrosOs & { estado?: StatusOs | undefined }, perfil: Papel) {
      const { estado, ...pedidos } = consulta;
      const fila = perfil === 'MECANICO' ? FILA_DO_MECANICO : undefined;
      // UC16: o mecânico não busca por cliente nem por período.
      const filtros = fila
        ? { ...pedidos, cliente: undefined, de: undefined, ate: undefined }
        : pedidos;
      // O estado pedido nunca alarga a fila do mecânico.
      const estados = estado ? (fila ?? [estado]).filter((e) => e === estado) : fila;
      const { itens, total } = await repo.listar({ ...filtros, estados });
      return paginaDe(itens.map(paraResumo), total, filtros);
    },

    async historico(id: string, perfil: Papel) {
      const os = await repo.buscarPorId(id);
      const foraDaFila = perfil === 'MECANICO' && os && !FILA_DO_MECANICO.includes(os.status);
      if (!os || foraDaFila) throw new NaoEncontrado('Ordem de serviço');
      const linhas = await repo.historico(id);
      return { itens: linhas.map((t) => ({ ...t, criadoEm: t.criadoEm.toISOString() })) };
    },

    async detalhar(id: string, perfil: Papel) {
      const os = await repo.buscarPorId(id);
      const foraDaFila = perfil === 'MECANICO' && os && !FILA_DO_MECANICO.includes(os.status);
      if (!os || foraDaFila) throw new NaoEncontrado('Ordem de serviço');
      return paraDetalhe(os, perfil);
    },
  };
}
