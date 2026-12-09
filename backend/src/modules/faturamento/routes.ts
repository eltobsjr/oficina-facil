import { Router } from 'express';
import { registrarRota } from '../../shared/http/rota.js';
import { ErroSchema } from '../../shared/openapi/zod.js';
import { autenticar, exigirPerfis } from '../usuarios/index.js';
import { repositorioPrisma } from './repository.js';
import { FaturamentoQuerySchema, FaturamentoSchema } from './schemas.js';
import { criarServicoFaturamento, type DependenciasFaturamento } from './service.js';

export const faturamentoRouter = Router();

let dependencias: DependenciasFaturamento | undefined;

export function definirDependenciasDeFaturamento(deps: DependenciasFaturamento | undefined) {
  dependencias = deps;
}

registrarRota(faturamentoRouter, {
  metodo: 'get',
  caminho: '/faturamento',
  resumo: 'Faturamento do período',
  tags: ['faturamento'],
  seguranca: 'bearer',
  middlewares: [autenticar, exigirPerfis('GERENTE')],
  query: FaturamentoQuerySchema,
  respostas: {
    200: { descricao: 'Total e detalhamento', schema: FaturamentoSchema },
    401: { descricao: 'Sem token ou token inválido', schema: ErroSchema },
    403: { descricao: 'Sem permissão para este perfil', schema: ErroSchema },
    422: { descricao: 'Período inválido', schema: ErroSchema },
  },
  handler: async ({ query }) => ({
    corpo: await criarServicoFaturamento(dependencias ?? { repo: repositorioPrisma }).consultar(
      query.de,
      query.ate,
    ),
  }),
});
