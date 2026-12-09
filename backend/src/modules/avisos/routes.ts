import { Router } from 'express';
import { registrarRota } from '../../shared/http/rota.js';
import { ErroSchema, IdParamSchema, z } from '../../shared/openapi/zod.js';
import { autenticar, exigirPerfis, usuarioDe } from '../usuarios/index.js';
import { repositorioPrisma } from './repository.js';
import { ListaAvisosQuerySchema, ListaAvisosSchema } from './schemas.js';
import { criarServicoAvisos, type DependenciasAvisos } from './service.js';

export const avisosRouter = Router();

let dependencias: Partial<DependenciasAvisos> | undefined;

export function definirDependenciasDeAvisos(deps: Partial<DependenciasAvisos> | undefined) {
  dependencias = deps;
}

function servico() {
  return criarServicoAvisos({
    repo: dependencias?.repo ?? repositorioPrisma,
    agora: dependencias?.agora ?? (() => new Date()),
  });
}

const quemRecebe = [autenticar, exigirPerfis('ATENDENTE', 'ALMOXARIFE', 'GERENTE')];
const respostasComuns = {
  401: { descricao: 'Sem token ou token inválido', schema: ErroSchema },
  403: { descricao: 'Sem permissão para este perfil', schema: ErroSchema },
};

registrarRota(avisosRouter, {
  metodo: 'get',
  caminho: '/avisos',
  resumo: 'Lista os próprios avisos',
  tags: ['avisos'],
  seguranca: 'bearer',
  middlewares: quemRecebe,
  query: ListaAvisosQuerySchema,
  respostas: { 200: { descricao: 'Avisos', schema: ListaAvisosSchema }, ...respostasComuns },
  handler: async ({ query, res }) => ({
    corpo: await servico().listar(usuarioDe(res).id, query),
  }),
});

registrarRota(avisosRouter, {
  metodo: 'post',
  caminho: '/avisos/:id/lido',
  resumo: 'Marca um aviso como lido',
  tags: ['avisos'],
  seguranca: 'bearer',
  middlewares: quemRecebe,
  params: IdParamSchema,
  respostas: {
    200: { descricao: 'Marcado', schema: z.object({ lido: z.boolean() }) },
    404: { descricao: 'Aviso não encontrado', schema: ErroSchema },
    ...respostasComuns,
  },
  handler: async ({ params, res }) => {
    await servico().marcarLido(params.id, usuarioDe(res).id);
    return { corpo: { lido: true } };
  },
});
