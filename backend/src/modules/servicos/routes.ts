import { Router } from 'express';
import { registrarRota } from '../../shared/http/rota.js';
import { ErroSchema, IdParamSchema } from '../../shared/openapi/zod.js';
import { autenticar, exigirPerfis, usuarioDe } from '../usuarios/index.js';
import { repositorioPrisma } from './repository.js';
import {
  AlterarServicoSchema,
  CriarServicoSchema,
  ListaServicosQuerySchema,
  ListaServicosSchema,
  ServicoSchema,
} from './schemas.js';
import {
  criarServicoServicos,
  type DependenciasServicos,
  type ServicoServicos,
} from './service.js';

export const servicosRouter = Router();

let dependencias: DependenciasServicos | undefined;

/** Testes injetam um repositório em memória. */
export function definirDependenciasDeServicos(deps: DependenciasServicos | undefined) {
  dependencias = deps;
}

export function servicoDeServicos(): ServicoServicos {
  return criarServicoServicos(dependencias ?? { repo: repositorioPrisma });
}

const apenasGerente = [autenticar, exigirPerfis('GERENTE')];

const respostasComuns = {
  401: { descricao: 'Sem token ou token inválido', schema: ErroSchema },
  403: { descricao: 'Sem permissão', schema: ErroSchema },
};

registrarRota(servicosRouter, {
  metodo: 'get',
  caminho: '/servicos',
  resumo: 'Lista serviços',
  descricao:
    'Busca por código ou descrição, paginada. Atendente e mecânico veem só os ativos; o gerente vê todos e pode filtrar por `ativo`.',
  tags: ['servicos'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('ATENDENTE', 'MECANICO', 'GERENTE')],
  query: ListaServicosQuerySchema,
  respostas: { 200: { descricao: 'Serviços', schema: ListaServicosSchema }, ...respostasComuns },
  handler: async ({ query, res }) => {
    const ativo = usuarioDe(res).perfil === 'GERENTE' ? query.ativo : true;
    return { corpo: await servicoDeServicos().listar({ ...query, ativo }) };
  },
});

registrarRota(servicosRouter, {
  metodo: 'post',
  caminho: '/servicos',
  resumo: 'Cadastra serviço',
  descricao:
    'Valor em centavos e tempo em minutos, ambos maiores que zero. Código já cadastrado devolve 409 com o existente em `detalhes.existente`.',
  tags: ['servicos'],
  seguranca: 'bearer',
  middlewares: apenasGerente,
  body: CriarServicoSchema,
  respostas: {
    201: { descricao: 'Serviço criado', schema: ServicoSchema },
    409: { descricao: 'Código já cadastrado', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ body }) => ({ status: 201, corpo: await servicoDeServicos().criar(body) }),
});

registrarRota(servicosRouter, {
  metodo: 'patch',
  caminho: '/servicos/:id',
  resumo: 'Altera serviço',
  descricao: 'Envia só o que mudou. Orçamentos já montados mantêm o valor que tinham.',
  tags: ['servicos'],
  seguranca: 'bearer',
  middlewares: apenasGerente,
  params: IdParamSchema,
  body: AlterarServicoSchema,
  respostas: {
    200: { descricao: 'Serviço alterado', schema: ServicoSchema },
    404: { descricao: 'Serviço não encontrado', schema: ErroSchema },
    409: { descricao: 'Código já cadastrado', schema: ErroSchema },
    422: { descricao: 'Dados inválidos', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, body }) => ({
    corpo: await servicoDeServicos().alterar(params.id, body),
  }),
});

registrarRota(servicosRouter, {
  metodo: 'post',
  caminho: '/servicos/:id/inativar',
  resumo: 'Inativa serviço',
  descricao: 'O serviço inativo some dos orçamentos novos; os já montados não mudam.',
  tags: ['servicos'],
  seguranca: 'bearer',
  middlewares: apenasGerente,
  params: IdParamSchema,
  respostas: {
    200: { descricao: 'Serviço inativado', schema: ServicoSchema },
    404: { descricao: 'Serviço não encontrado', schema: ErroSchema },
    422: { descricao: 'Identificador inválido', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params }) => ({ corpo: await servicoDeServicos().inativar(params.id) }),
});
