/**
 * Regras do módulo de peças (UC04) e da entrada no estoque (UC18).
 *
 * A peça nasce com saldo zero e o código é único (409 com o cadastro existente). O saldo nunca
 * é editado: só muda por entrada (aqui), baixa ou estorno (UC13 e UC17), sempre com uma linha no
 * razão (RN07). Dinheiro em centavos inteiros. Só o almoxarife escreve; atendente e mecânico
 * leem as peças ativas.
 */

import { gravarSemDuplicar } from '../../shared/db/unicidade.js';
import { NaoEncontrado, RegraDeNegocio } from '../../shared/errors/app-error.js';
import { paginaDe, type Paginacao } from '../../shared/paginacao.js';
import type {
  DadosAlteracaoPeca,
  DadosNovaPeca,
  FiltrosPecas,
  MovimentacaoRegistro,
  PecaRegistro,
  RepositorioPecas,
} from './repository.js';

export interface PecaResposta extends PecaRegistro {
  abaixoDoMinimo: boolean;
}

export interface MovimentacaoResposta {
  id: string;
  pecaId: string;
  tipo: MovimentacaoRegistro['tipo'];
  quantidade: number;
  custoUnitarioCentavos: number | null;
  documentoOrigem: string | null;
  osId: string | null;
  usuarioId: string;
  criadoEm: string;
}

export function paraResposta(p: PecaRegistro): PecaResposta {
  return {
    id: p.id,
    codigo: p.codigo,
    descricao: p.descricao,
    precoCentavos: p.precoCentavos,
    saldo: p.saldo,
    estoqueMinimo: p.estoqueMinimo,
    abaixoDoMinimo: p.saldo < p.estoqueMinimo,
    ativo: p.ativo,
  };
}

function movimentacaoResposta(m: MovimentacaoRegistro): MovimentacaoResposta {
  return {
    id: m.id,
    pecaId: m.pecaId,
    tipo: m.tipo,
    quantidade: m.quantidade,
    custoUnitarioCentavos: m.custoUnitarioCentavos,
    documentoOrigem: m.documentoOrigem,
    osId: m.osId,
    usuarioId: m.usuarioId,
    criadoEm: m.criadoEm.toISOString(),
  };
}

function codigoDuplicado(existente: PecaRegistro) {
  return new RegraDeNegocio('codigo_duplicado', 'Já existe uma peça com este código', {
    existente: paraResposta(existente),
  });
}

export interface DependenciasPecas {
  repo: RepositorioPecas;
}

export function criarServicoPecas({ repo }: DependenciasPecas) {
  async function obter(id: string): Promise<PecaRegistro> {
    const peca = await repo.buscarPorId(id);
    if (!peca) throw new NaoEncontrado('Peça');
    return peca;
  }

  function gravar<T>(codigo: string | undefined, operacao: () => Promise<T>): Promise<T> {
    return gravarSemDuplicar(
      operacao,
      async () => (codigo ? repo.buscarPorCodigo(codigo) : null),
      codigoDuplicado,
    );
  }

  return {
    async listar(filtros: FiltrosPecas) {
      const { itens, total } = await repo.listar(filtros);
      return paginaDe(itens.map(paraResposta), total, filtros);
    },

    async detalhar(id: string): Promise<PecaResposta> {
      return paraResposta(await obter(id));
    },

    async criar(dados: DadosNovaPeca): Promise<PecaResposta> {
      const existente = await repo.buscarPorCodigo(dados.codigo);
      if (existente) throw codigoDuplicado(existente);
      return paraResposta(await gravar(dados.codigo, () => repo.criar(dados)));
    },

    async alterar(id: string, dados: DadosAlteracaoPeca): Promise<PecaResposta> {
      const atual = await obter(id);
      if (dados.codigo !== undefined && dados.codigo !== atual.codigo) {
        const existente = await repo.buscarPorCodigo(dados.codigo);
        if (existente) throw codigoDuplicado(existente);
      }
      return paraResposta(await gravar(dados.codigo, () => repo.atualizar(id, dados)));
    },

    async inativar(id: string): Promise<PecaResposta> {
      const atual = await obter(id);
      if (!atual.ativo) return paraResposta(atual);
      return paraResposta(await repo.inativar(id));
    },

    async registrarEntrada(
      pecaId: string,
      dados: { quantidade: number; custoUnitarioCentavos: number; documentoOrigem: string },
      usuarioId: string,
    ) {
      const peca = await obter(pecaId);
      if (!peca.ativo) {
        throw new RegraDeNegocio('peca_inativa', 'Peça inativa não recebe entrada de estoque');
      }
      const resultado = await repo.registrarEntrada(pecaId, { ...dados, usuarioId });
      return {
        peca: paraResposta(resultado.peca),
        movimentacao: movimentacaoResposta(resultado.movimentacao),
      };
    },

    async listarMovimentacoes(pecaId: string, paginacao: Paginacao) {
      await obter(pecaId);
      const { itens, total } = await repo.listarMovimentacoes(pecaId, paginacao);
      return paginaDe(itens.map(movimentacaoResposta), total, paginacao);
    },
  };
}

export type ServicoPecas = ReturnType<typeof criarServicoPecas>;
