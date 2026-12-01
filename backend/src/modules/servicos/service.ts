/**
 * Regras do módulo de serviços (UC05, só o gerente altera; o atendente lê os ativos).
 *
 * O código é único (409 com o cadastro existente). Valor e tempo são inteiros maiores que zero,
 * e o valor é em centavos. Alterar o preço aqui não reescreve orçamentos já montados: os itens do
 * orçamento guardam o valor do momento (feature 009).
 */

import { gravarSemDuplicar } from '../../shared/db/unicidade.js';
import { NaoEncontrado, RegraDeNegocio } from '../../shared/errors/app-error.js';
import { paginaDe } from '../../shared/paginacao.js';
import type {
  DadosAlteracaoServico,
  DadosNovoServico,
  FiltrosServicos,
  RepositorioServicos,
  ServicoRegistro,
} from './repository.js';

export type ServicoResposta = ServicoRegistro;

function paraResposta(s: ServicoRegistro): ServicoResposta {
  return {
    id: s.id,
    codigo: s.codigo,
    descricao: s.descricao,
    valorCentavos: s.valorCentavos,
    tempoEstimadoMin: s.tempoEstimadoMin,
    ativo: s.ativo,
  };
}

function codigoDuplicado(existente: ServicoRegistro) {
  return new RegraDeNegocio('codigo_duplicado', 'Já existe um serviço com este código', {
    existente: paraResposta(existente),
  });
}

export interface DependenciasServicos {
  repo: RepositorioServicos;
}

export function criarServicoServicos({ repo }: DependenciasServicos) {
  async function obter(id: string): Promise<ServicoRegistro> {
    const servico = await repo.buscarPorId(id);
    if (!servico) throw new NaoEncontrado('Serviço');
    return servico;
  }

  function gravar<T>(codigo: string | undefined, operacao: () => Promise<T>): Promise<T> {
    return gravarSemDuplicar(
      operacao,
      async () => (codigo ? repo.buscarPorCodigo(codigo) : null),
      codigoDuplicado,
    );
  }

  return {
    async listar(filtros: FiltrosServicos) {
      const { itens, total } = await repo.listar(filtros);
      return paginaDe(itens.map(paraResposta), total, filtros);
    },

    async criar(dados: DadosNovoServico): Promise<ServicoResposta> {
      const existente = await repo.buscarPorCodigo(dados.codigo);
      if (existente) throw codigoDuplicado(existente);
      return paraResposta(await gravar(dados.codigo, () => repo.criar(dados)));
    },

    async alterar(id: string, dados: DadosAlteracaoServico): Promise<ServicoResposta> {
      const atual = await obter(id);
      if (dados.codigo !== undefined && dados.codigo !== atual.codigo) {
        const existente = await repo.buscarPorCodigo(dados.codigo);
        if (existente) throw codigoDuplicado(existente);
      }
      return paraResposta(await gravar(dados.codigo, () => repo.atualizar(id, dados)));
    },

    async inativar(id: string): Promise<ServicoResposta> {
      const atual = await obter(id);
      if (!atual.ativo) return paraResposta(atual);
      return paraResposta(await repo.inativar(id));
    },
  };
}

export type ServicoServicos = ReturnType<typeof criarServicoServicos>;
