/**
 * Cálculo e regras do orçamento (UC09, RN02). Tudo em centavos inteiros.
 */

import type { TipoItem } from '../../shared/db/prisma.js';
import { NaoEncontrado, RegraDeNegocio } from '../../shared/errors/app-error.js';

export interface ItemPedido {
  tipo: TipoItem;
  id: string;
  quantidade: number;
}

export interface ItemDoOrcamento extends ItemPedido {
  descricao: string;
  valorUnitarioCentavos: number;
}

export interface ItemDoCatalogo {
  tipo: TipoItem;
  id: string;
  descricao: string;
  valorCentavos: number;
  ativo: boolean;
}

export interface Orcamento {
  itens: ItemDoOrcamento[];
  subtotalCentavos: number;
  descontoCentavos: number;
  totalCentavos: number;
  /** Último pedido de desconto que ainda vale para estes valores. */
  autorizacao?: {
    status: string;
    descontoSolicitadoCentavos: number;
    descontoAutorizadoCentavos: number | null;
  } | null;
}

/** Teto do inteiro de 32 bits que o banco usa para centavos. */
const MAXIMO_EM_CENTAVOS = 2_147_483_647;

/**
 * Item que já estava no orçamento mantém a descrição e o valor da época (CA03 da 005); item novo
 * vem do catálogo e precisa estar ativo.
 */
export function montarOrcamento(
  pedidos: ItemPedido[],
  descontoCentavos: number,
  anteriores: ItemDoOrcamento[],
  catalogo: ItemDoCatalogo[],
): Orcamento {
  const itens = pedidos.map((p): ItemDoOrcamento => {
    const mesmo = (i: { tipo: TipoItem; id: string }) => i.tipo === p.tipo && i.id === p.id;
    const anterior = anteriores.find(mesmo);
    if (anterior) return { ...anterior, quantidade: p.quantidade };
    const doCatalogo = catalogo.find(mesmo);
    if (!doCatalogo) throw new NaoEncontrado(p.tipo === 'SERVICO' ? 'Serviço' : 'Peça');
    if (!doCatalogo.ativo) {
      throw new RegraDeNegocio('item_inativo', `${doCatalogo.descricao} está inativo`);
    }
    return {
      ...p,
      descricao: doCatalogo.descricao,
      valorUnitarioCentavos: doCatalogo.valorCentavos,
    };
  });
  const subtotalCentavos = itens.reduce((s, i) => s + i.quantidade * i.valorUnitarioCentavos, 0);
  if (subtotalCentavos > MAXIMO_EM_CENTAVOS) {
    throw new RegraDeNegocio('valor_alto_demais', 'O orçamento passa do valor máximo aceito');
  }
  if (descontoCentavos > subtotalCentavos) {
    throw new RegraDeNegocio(
      'desconto_maior_que_subtotal',
      'O desconto não pode passar do subtotal',
    );
  }
  return {
    itens,
    subtotalCentavos,
    descontoCentavos,
    totalCentavos: subtotalCentavos - descontoCentavos,
  };
}

/** "Acima de 10%" é estritamente maior (RN02), em aritmética inteira. */
export function exigeAutorizacao(subtotalCentavos: number, descontoCentavos: number): boolean {
  return descontoCentavos * 100 > subtotalCentavos * 10;
}

export interface Autorizacao {
  status: string;
  subtotalCentavosRef: number;
  descontoAutorizadoCentavos: number | null;
}

export function validarConfirmacao(orcamento: Orcamento | null, autorizacoes: Autorizacao[]): void {
  if (!orcamento || orcamento.itens.length === 0) {
    throw new RegraDeNegocio('orcamento_vazio', 'Inclua ao menos um serviço ou peça');
  }
  const { subtotalCentavos, descontoCentavos } = orcamento;
  if (!exigeAutorizacao(subtotalCentavos, descontoCentavos)) return;
  const valida = autorizacoes.some(
    (a) =>
      a.status === 'APROVADA' &&
      a.subtotalCentavosRef === subtotalCentavos &&
      a.descontoAutorizadoCentavos === descontoCentavos,
  );
  if (!valida) {
    throw new RegraDeNegocio(
      'desconto_sem_autorizacao',
      'Desconto acima de 10% exige autorização do gerente',
    );
  }
}

export interface Solicitacao extends Autorizacao {
  descontoSolicitadoCentavos: number;
}

/** O pedido só vale enquanto os valores do orçamento forem os da hora em que foi feito. */
export function solicitacaoVale(s: Solicitacao, orcamento: Orcamento): boolean {
  const desconto =
    s.status === 'APROVADA' ? s.descontoAutorizadoCentavos : s.descontoSolicitadoCentavos;
  return (
    s.subtotalCentavosRef === orcamento.subtotalCentavos &&
    // Recusado continua visível enquanto o subtotal for o mesmo.
    (s.status === 'RECUSADA' || desconto === orcamento.descontoCentavos)
  );
}

export function validarSolicitacao(orcamento: Orcamento | null, pedidos: Solicitacao[]): void {
  if (!orcamento || !exigeAutorizacao(orcamento.subtotalCentavos, orcamento.descontoCentavos)) {
    throw new RegraDeNegocio(
      'desconto_nao_exige_autorizacao',
      'Só desconto acima de 10% precisa de autorização',
    );
  }
  if (pedidos.some((p) => p.status === 'PENDENTE' && solicitacaoVale(p, orcamento))) {
    throw new RegraDeNegocio('desconto_ja_solicitado', 'Já há um pedido aguardando o gerente');
  }
}

export interface Decisao {
  aprovar: boolean;
  descontoAutorizadoCentavos?: number | undefined;
}

/** Devolve o desconto autorizado, ou `null` na recusa. */
export function validarDecisao(
  decisao: Decisao,
  pedido: Solicitacao,
  orcamento: Orcamento,
): number | null {
  if (pedido.status !== 'PENDENTE') {
    throw new RegraDeNegocio('solicitacao_ja_decidida', 'Este pedido já foi decidido');
  }
  if (!solicitacaoVale(pedido, orcamento)) {
    throw new RegraDeNegocio(
      'solicitacao_desatualizada',
      'O orçamento mudou depois do pedido; o atendente precisa pedir de novo',
    );
  }
  if (!decisao.aprovar) return null;
  const valor = decisao.descontoAutorizadoCentavos ?? pedido.descontoSolicitadoCentavos;
  if (valor > pedido.descontoSolicitadoCentavos) {
    throw new RegraDeNegocio('desconto_acima_do_pedido', 'Autorize até o valor pedido');
  }
  return valor;
}

export type Situacao = 'PEDIDO' | 'APROVADO' | 'RECUSADO';

export interface Complemento extends Orcamento {
  id: string;
  numero: number;
  situacao: Situacao;
  pedido: string;
}

/** Complemento que ainda pode ser revisado e respondido. */
export function exigirPendente(complemento: Complemento | null): Complemento {
  if (!complemento) throw new NaoEncontrado('Orçamento complementar');
  if (complemento.situacao !== 'PEDIDO') {
    throw new RegraDeNegocio('complemento_ja_respondido', 'O cliente já respondeu este pedido');
  }
  return complemento;
}
