import { Router } from 'express';
import { registrarRota } from '../../shared/http/rota.js';
import { ErroSchema, IdParamSchema } from '../../shared/openapi/zod.js';
import { PaginacaoQuerySchema } from '../../shared/paginacao.js';
import { autenticar, exigirPerfis, usuarioDe } from '../usuarios/index.js';
import { repositorioPrisma } from './repository.js';
import {
  AbrirOsSchema,
  CancelarSchema,
  EntregarSchema,
  HistoricoSchema,
  LancarPecaSchema,
  PecaUsadaParamSchema,
  ComplementoParamSchema,
  ObservacaoSchema,
  PedirComplementoSchema,
  DecisaoSchema,
  ListaSolicitacoesSchema,
  SolicitacaoSchema,
  DiagnosticoSchema,
  ListaOsQuerySchema,
  ListaOsSchema,
  MontarOrcamentoSchema,
  OsSchema,
  RespostaDoClienteSchema,
} from './schemas.js';
import { criarServicoOs, type DependenciasOs } from './service.js';

export const osRouter = Router();

let dependencias: Partial<DependenciasOs> | undefined;

/** Testes injetam um repositório em memória e um relógio fixo. */
export function definirDependenciasDeOs(deps: Partial<DependenciasOs> | undefined) {
  dependencias = deps;
}

function servico() {
  return criarServicoOs({
    repo: dependencias?.repo ?? repositorioPrisma,
    agora: dependencias?.agora ?? (() => new Date()),
  });
}

const quemConsulta = [autenticar, exigirPerfis('ATENDENTE', 'GERENTE', 'MECANICO')];

const respostasComuns = {
  401: { descricao: 'Sem token ou token inválido', schema: ErroSchema },
  403: { descricao: 'Sem permissão para este perfil', schema: ErroSchema },
};

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/os',
  resumo: 'Abre uma OS',
  descricao:
    'A OS nasce `ABERTA`. Veículo com OS ativa devolve 409 com a OS em `detalhes.existente`.',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('ATENDENTE')],
  body: AbrirOsSchema,
  respostas: {
    201: { descricao: 'OS aberta', schema: OsSchema },
    404: { descricao: 'Cliente ou veículo não encontrado', schema: ErroSchema },
    409: { descricao: 'Veículo com OS ativa, ou cadastro inativo', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ body, res }) => ({
    status: 201,
    corpo: await servico().abrir(body, usuarioDe(res)),
  }),
});

registrarRota(osRouter, {
  metodo: 'get',
  caminho: '/os',
  resumo: 'Lista as OS',
  descricao: 'Da mais nova para a mais antiga. O mecânico vê só a fila da sua etapa.',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: quemConsulta,
  query: ListaOsQuerySchema,
  respostas: {
    200: { descricao: 'Ordens de serviço', schema: ListaOsSchema },
    422: { descricao: 'Parâmetros inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ query, res }) => ({
    corpo: await servico().listar(query, usuarioDe(res).perfil),
  }),
});

registrarRota(osRouter, {
  metodo: 'get',
  caminho: '/os/:id',
  resumo: 'Detalha uma OS',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: quemConsulta,
  params: IdParamSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'OS não encontrada', schema: ErroSchema },
    422: { descricao: 'Identificador inválido', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, res }) => ({
    corpo: await servico().detalhar(params.id, usuarioDe(res).perfil),
  }),
});

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/os/:id/diagnostico',
  resumo: 'Registra o diagnóstico',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('MECANICO')],
  params: IdParamSchema,
  body: DiagnosticoSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'OS não encontrada', schema: ErroSchema },
    409: { descricao: 'OS fora do estado ABERTA', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, body, res }) => ({
    corpo: await servico().diagnosticar(params.id, body, usuarioDe(res).id, true),
  }),
});

registrarRota(osRouter, {
  metodo: 'put',
  caminho: '/os/:id/diagnostico/rascunho',
  resumo: 'Guarda o rascunho do diagnóstico',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('MECANICO')],
  params: IdParamSchema,
  body: DiagnosticoSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'OS não encontrada', schema: ErroSchema },
    409: { descricao: 'OS fora do estado ABERTA', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, body, res }) => ({
    corpo: await servico().diagnosticar(params.id, body, usuarioDe(res).id, false),
  }),
});

registrarRota(osRouter, {
  metodo: 'put',
  caminho: '/os/:id/orcamento',
  resumo: 'Grava os itens e o desconto do orçamento',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('ATENDENTE')],
  params: IdParamSchema,
  body: MontarOrcamentoSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'OS, serviço ou peça não encontrado', schema: ErroSchema },
    409: { descricao: 'Estado, item ou desconto não permitem', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, body, res }) => ({
    corpo: await servico().orcar(params.id, body, usuarioDe(res).perfil),
  }),
});

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/os/:id/orcamento/confirmar',
  resumo: 'Confirma o orçamento',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('ATENDENTE')],
  params: IdParamSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'OS, serviço ou peça não encontrado', schema: ErroSchema },
    409: { descricao: 'Estado, item ou desconto não permitem', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, res }) => ({
    corpo: await servico().confirmarOrcamento(params.id, usuarioDe(res)),
  }),
});

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/os/:id/orcamento/solicitacao-desconto',
  resumo: 'Pede autorização de desconto acima de 10%',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('ATENDENTE')],
  params: IdParamSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'OS não encontrada', schema: ErroSchema },
    409: { descricao: 'Não precisa ou já foi pedido', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, res }) => ({
    corpo: await servico().solicitarDesconto(params.id, usuarioDe(res)),
  }),
});

registrarRota(osRouter, {
  metodo: 'get',
  caminho: '/solicitacoes-desconto',
  resumo: 'Lista pedidos de desconto, pendentes primeiro',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('GERENTE')],
  query: PaginacaoQuerySchema,
  respostas: {
    200: { descricao: 'Pedidos', schema: ListaSolicitacoesSchema },
    ...respostasComuns,
  },
  handler: async ({ query }) => ({ corpo: await servico().listarSolicitacoes(query) }),
});

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/solicitacoes-desconto/:id/decisao',
  resumo: 'Aprova (até o valor pedido) ou recusa um desconto',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('GERENTE')],
  params: IdParamSchema,
  body: DecisaoSchema,
  respostas: {
    200: { descricao: 'Pedido decidido', schema: SolicitacaoSchema },
    404: { descricao: 'Pedido não encontrado', schema: ErroSchema },
    409: { descricao: 'Já decidido, desatualizado ou acima do pedido', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, body, res }) => ({
    corpo: await servico().decidirDesconto(params.id, usuarioDe(res).id, body),
  }),
});

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/os/:id/aprovacao',
  resumo: 'Registra a aprovação ou a recusa do cliente',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('ATENDENTE')],
  params: IdParamSchema,
  body: RespostaDoClienteSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'OS não encontrada', schema: ErroSchema },
    409: { descricao: 'A OS não está aguardando aprovação', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, body, res }) => ({
    corpo: await servico().responderOrcamento(params.id, body, usuarioDe(res)),
  }),
});

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/os/:id/orcamento/revisao',
  resumo: 'Reabre o orçamento antes da resposta do cliente',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('ATENDENTE')],
  params: IdParamSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'OS não encontrada', schema: ErroSchema },
    409: { descricao: 'A OS não está aguardando aprovação', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, res }) => ({
    corpo: await servico().revisarOrcamento(params.id, usuarioDe(res)),
  }),
});

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/os/:id/execucao',
  resumo: 'Inicia a execução',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('MECANICO')],
  params: IdParamSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'Não encontrado', schema: ErroSchema },
    409: { descricao: 'O estado não permite', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, res }) => ({
    corpo: await servico().iniciarExecucao(params.id, usuarioDe(res).id),
  }),
});

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/os/:id/observacoes',
  resumo: 'Anota o andamento',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('MECANICO')],
  params: IdParamSchema,
  body: ObservacaoSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'Não encontrado', schema: ErroSchema },
    409: { descricao: 'O estado não permite', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, body, res }) => ({
    corpo: await servico().anotar(params.id, body.texto, usuarioDe(res).id),
  }),
});

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/os/:id/complementos',
  resumo: 'Pede um orçamento complementar',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('MECANICO')],
  params: IdParamSchema,
  body: PedirComplementoSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'Não encontrado', schema: ErroSchema },
    409: { descricao: 'O estado não permite', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, body }) => ({
    corpo: await servico().pedirComplemento(params.id, body),
  }),
});

registrarRota(osRouter, {
  metodo: 'put',
  caminho: '/os/:id/complementos/:complementoId',
  resumo: 'Revisa itens e desconto do complemento',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('ATENDENTE')],
  params: ComplementoParamSchema,
  body: MontarOrcamentoSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'Não encontrado', schema: ErroSchema },
    409: { descricao: 'O estado não permite', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, body, res }) => ({
    corpo: await servico().revisarComplemento(
      params.id,
      params.complementoId,
      body,
      usuarioDe(res).perfil,
    ),
  }),
});

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/os/:id/complementos/:complementoId/solicitacao-desconto',
  resumo: 'Pede autorização de desconto do complemento',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('ATENDENTE')],
  params: ComplementoParamSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'Não encontrado', schema: ErroSchema },
    409: { descricao: 'O estado não permite', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, res }) => ({
    corpo: await servico().solicitarDesconto(params.id, usuarioDe(res), params.complementoId),
  }),
});

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/os/:id/complementos/:complementoId/resposta',
  resumo: 'Registra a resposta do cliente ao complemento',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('ATENDENTE')],
  params: ComplementoParamSchema,
  body: RespostaDoClienteSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'Não encontrado', schema: ErroSchema },
    409: { descricao: 'O estado não permite', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, body, res }) => ({
    corpo: await servico().responderComplemento(
      params.id,
      params.complementoId,
      body,
      usuarioDe(res),
    ),
  }),
});

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/os/:id/pecas-usadas',
  resumo: 'Lança peça usada e baixa o saldo',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('MECANICO')],
  params: IdParamSchema,
  body: LancarPecaSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'OS não encontrada', schema: ErroSchema },
    409: { descricao: 'Estado, peça não aprovada ou sem saldo', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, body, res }) => ({
    corpo: await servico().lancarPeca(params.id, body, usuarioDe(res).id),
  }),
});

registrarRota(osRouter, {
  metodo: 'delete',
  caminho: '/os/:id/pecas-usadas/:pecaUsadaId',
  resumo: 'Remove um lançamento e devolve o saldo',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('MECANICO')],
  params: PecaUsadaParamSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'Não encontrado', schema: ErroSchema },
    409: { descricao: 'O estado não permite', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, res }) => ({
    corpo: await servico().estornarPeca(params.id, params.pecaUsadaId, usuarioDe(res).id),
  }),
});

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/os/:id/concluir',
  resumo: 'Conclui o serviço',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('MECANICO')],
  params: IdParamSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'Não encontrado', schema: ErroSchema },
    409: { descricao: 'A regra não permite', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, res }) => ({
    corpo: await servico().concluir(params.id, usuarioDe(res).id),
  }),
});

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/os/:id/entregar',
  resumo: 'Registra o pagamento e entrega',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('ATENDENTE')],
  params: IdParamSchema,
  body: EntregarSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'Não encontrado', schema: ErroSchema },
    409: { descricao: 'A regra não permite', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, body, res }) => ({
    corpo: await servico().entregar(params.id, body.pagamentos, usuarioDe(res).id),
  }),
});

registrarRota(osRouter, {
  metodo: 'post',
  caminho: '/os/:id/cancelar',
  resumo: 'Cancela a OS',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('ATENDENTE', 'GERENTE')],
  params: IdParamSchema,
  body: CancelarSchema,
  respostas: {
    200: { descricao: 'Ordem de serviço', schema: OsSchema },
    404: { descricao: 'Não encontrado', schema: ErroSchema },
    409: { descricao: 'A regra não permite', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, body, res }) => ({
    corpo: await servico().cancelar(params.id, body, usuarioDe(res)),
  }),
});

registrarRota(osRouter, {
  metodo: 'get',
  caminho: '/os/:id/historico',
  resumo: 'Transições de estado da OS',
  tags: ['os'],
  seguranca: 'bearer',
  middlewares: quemConsulta,
  params: IdParamSchema,
  respostas: {
    200: { descricao: 'Histórico', schema: HistoricoSchema },
    404: { descricao: 'Não encontrado', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, res }) => ({
    corpo: await servico().historico(params.id, usuarioDe(res).perfil),
  }),
});
