import { Router } from 'express';
import { registrarRota } from '../../shared/http/rota.js';
import { ErroSchema, IdParamSchema } from '../../shared/openapi/zod.js';
import { PaginacaoQuerySchema } from '../../shared/paginacao.js';
import { autenticar, exigirPerfis, usuarioDe } from '../usuarios/index.js';
import { repositorioPrisma } from './repository.js';
import {
  AlterarPecaSchema,
  CriarPecaSchema,
  EntradaRespostaSchema,
  EntradaSchema,
  ListaMovimentacoesSchema,
  ListaPecasQuerySchema,
  ListaPecasSchema,
  PecaSchema,
} from './schemas.js';
import { criarServicoPecas, type DependenciasPecas, type ServicoPecas } from './service.js';

export const pecasRouter = Router();

let dependencias: DependenciasPecas | undefined;

/** Testes injetam um repositório em memória. */
export function definirDependenciasDePecas(deps: DependenciasPecas | undefined) {
  dependencias = deps;
}

export function servicoDePecas(): ServicoPecas {
  return criarServicoPecas(dependencias ?? { repo: repositorioPrisma });
}

const apenasAlmoxarife = [autenticar, exigirPerfis('ALMOXARIFE')];

const respostasComuns = {
  401: { descricao: 'Sem token ou token inválido', schema: ErroSchema },
  403: { descricao: 'Sem permissão', schema: ErroSchema },
};

registrarRota(pecasRouter, {
  metodo: 'get',
  caminho: '/pecas',
  resumo: 'Lista peças',
  descricao:
    'Busca por código ou descrição, paginada. Atendente e mecânico veem só as ativas; o almoxarife vê todas e pode filtrar por `ativo`. Use `abaixoDoMinimo=true` para o alerta de estoque baixo.',
  tags: ['pecas'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('ATENDENTE', 'MECANICO', 'ALMOXARIFE')],
  query: ListaPecasQuerySchema,
  respostas: { 200: { descricao: 'Peças', schema: ListaPecasSchema }, ...respostasComuns },
  handler: async ({ query, res }) => {
    const ativo = usuarioDe(res).perfil === 'ALMOXARIFE' ? query.ativo : true;
    return { corpo: await servicoDePecas().listar({ ...query, ativo }) };
  },
});

registrarRota(pecasRouter, {
  metodo: 'post',
  caminho: '/pecas',
  resumo: 'Cadastra peça',
  descricao:
    'A peça nasce com saldo zero. Preço em centavos, maior que zero. Código já cadastrado devolve 409 com o existente em `detalhes.existente`.',
  tags: ['pecas'],
  seguranca: 'bearer',
  middlewares: apenasAlmoxarife,
  body: CriarPecaSchema,
  respostas: {
    201: { descricao: 'Peça criada', schema: PecaSchema },
    409: { descricao: 'Código já cadastrado', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ body }) => ({ status: 201, corpo: await servicoDePecas().criar(body) }),
});

registrarRota(pecasRouter, {
  metodo: 'get',
  caminho: '/pecas/:id',
  resumo: 'Detalha peça',
  tags: ['pecas'],
  seguranca: 'bearer',
  middlewares: apenasAlmoxarife,
  params: IdParamSchema,
  respostas: {
    200: { descricao: 'Peça', schema: PecaSchema },
    404: { descricao: 'Peça não encontrada', schema: ErroSchema },
    422: { descricao: 'Identificador inválido', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params }) => ({ corpo: await servicoDePecas().detalhar(params.id) }),
});

registrarRota(pecasRouter, {
  metodo: 'patch',
  caminho: '/pecas/:id',
  resumo: 'Altera peça',
  descricao: 'Envia só o que mudou. Mandar `saldo` é 422: o saldo só muda por movimentação.',
  tags: ['pecas'],
  seguranca: 'bearer',
  middlewares: apenasAlmoxarife,
  params: IdParamSchema,
  body: AlterarPecaSchema,
  respostas: {
    200: { descricao: 'Peça alterada', schema: PecaSchema },
    404: { descricao: 'Peça não encontrada', schema: ErroSchema },
    409: { descricao: 'Código já cadastrado', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, body }) => ({
    corpo: await servicoDePecas().alterar(params.id, body),
  }),
});

registrarRota(pecasRouter, {
  metodo: 'post',
  caminho: '/pecas/:id/inativar',
  resumo: 'Inativa peça',
  descricao: 'A peça inativa some das listas de atendente e mecânico; o histórico é mantido.',
  tags: ['pecas'],
  seguranca: 'bearer',
  middlewares: apenasAlmoxarife,
  params: IdParamSchema,
  respostas: {
    200: { descricao: 'Peça inativada', schema: PecaSchema },
    404: { descricao: 'Peça não encontrada', schema: ErroSchema },
    422: { descricao: 'Identificador inválido', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params }) => ({ corpo: await servicoDePecas().inativar(params.id) }),
});

registrarRota(pecasRouter, {
  metodo: 'post',
  caminho: '/pecas/:id/entradas',
  resumo: 'Dá entrada no estoque',
  descricao:
    'Soma a quantidade ao saldo e grava a movimentação (data, responsável, custo e nota de origem) na mesma transação. Quantidade menor ou igual a zero é 422.',
  tags: ['pecas'],
  seguranca: 'bearer',
  middlewares: apenasAlmoxarife,
  params: IdParamSchema,
  body: EntradaSchema,
  respostas: {
    201: { descricao: 'Entrada registrada', schema: EntradaRespostaSchema },
    404: { descricao: 'Peça não encontrada', schema: ErroSchema },
    409: { descricao: 'Peça inativa', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, body, res }) => ({
    status: 201,
    corpo: await servicoDePecas().registrarEntrada(params.id, body, usuarioDe(res).id),
  }),
});

registrarRota(pecasRouter, {
  metodo: 'get',
  caminho: '/pecas/:id/movimentacoes',
  resumo: 'Razão do estoque da peça',
  descricao: 'Entradas, baixas e estornos, da mais recente para a mais antiga.',
  tags: ['pecas'],
  seguranca: 'bearer',
  middlewares: apenasAlmoxarife,
  params: IdParamSchema,
  query: PaginacaoQuerySchema,
  respostas: {
    200: { descricao: 'Movimentações', schema: ListaMovimentacoesSchema },
    404: { descricao: 'Peça não encontrada', schema: ErroSchema },
    422: { descricao: 'Parâmetro inválido', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, query }) => ({
    corpo: await servicoDePecas().listarMovimentacoes(params.id, query),
  }),
});
