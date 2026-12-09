/** Regras de concluir (014), entregar (015) e cancelar (017). */

import { NaoEncontrado, RegraDeNegocio } from '../../shared/errors/app-error.js';

export interface Pagamento {
  forma: 'DINHEIRO' | 'CARTAO' | 'PIX';
  valorCentavos: number;
}

export interface NaoDevolvida {
  pecaUsadaId: string;
  motivo: string;
}

/** O que o cliente paga: o orçamento principal mais os complementos aprovados. */
export function totalAPagar(
  principal: { totalCentavos: number } | null | undefined,
  complementos: { situacao: string; totalCentavos: number }[],
): number {
  return complementos
    .filter((c) => c.situacao === 'APROVADO')
    .reduce((soma, c) => soma + c.totalCentavos, principal?.totalCentavos ?? 0);
}

/** RN08 e decisão 009: sem fiado, parcial nem troco. */
export function exigirSomaIgual(pagamentos: Pagamento[], total: number): void {
  const soma = pagamentos.reduce((s, p) => s + p.valorCentavos, 0);
  if (soma !== total) {
    throw new RegraDeNegocio(
      'pagamento_diferente_do_total',
      soma < total
        ? 'Os pagamentos somam menos que o total da OS'
        : 'Os pagamentos somam mais que o total da OS',
      { totalCentavos: total, somaCentavos: soma },
    );
  }
}

/** Só se marca "não devolver" um lançamento que existe nesta OS. */
export function exigirLancamentos(naoDevolver: NaoDevolvida[], lancados: string[]): void {
  if (naoDevolver.some((n) => !lancados.includes(n.pecaUsadaId))) {
    throw new NaoEncontrado('Lançamento');
  }
}
