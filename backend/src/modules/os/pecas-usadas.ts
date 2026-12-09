/** Peças usadas: só entra o que o cliente aprovou, até a quantidade aprovada (013 CA03). */

import { RegraDeNegocio } from '../../shared/errors/app-error.js';

export interface PecaAprovada {
  pecaId: string;
  descricao: string;
  aprovada: number;
  lancada: number;
  valorUnitarioCentavos: number;
}

export interface PecaUsada {
  id: string;
  pecaId: string;
  descricao: string;
  quantidade: number;
  valorUnitarioCentavos: number;
  mecanicoNome: string;
  criadoEm: Date;
}

interface Orcado {
  tipo: 'SERVICO' | 'PECA';
  id: string;
  descricao: string;
  quantidade: number;
  valorUnitarioCentavos: number;
}

/** Soma o orçamento principal e os complementos aprovados e desconta o que já foi lançado. */
export function pecasAprovadas(
  itens: Orcado[],
  usadas: { pecaId: string; quantidade: number }[],
): PecaAprovada[] {
  const porPeca = new Map<string, PecaAprovada>();
  for (const i of itens) {
    if (i.tipo !== 'PECA') continue;
    const atual = porPeca.get(i.id);
    porPeca.set(i.id, {
      pecaId: i.id,
      descricao: i.descricao,
      aprovada: (atual?.aprovada ?? 0) + i.quantidade,
      lancada: 0,
      valorUnitarioCentavos: i.valorUnitarioCentavos,
    });
  }
  for (const u of usadas) {
    const peca = porPeca.get(u.pecaId);
    if (peca) peca.lancada += u.quantidade;
  }
  return [...porPeca.values()];
}

export function exigirAprovada(aprovadas: PecaAprovada[], pecaId: string, quantidade: number) {
  const peca = aprovadas.find((p) => p.pecaId === pecaId);
  const disponivel = peca ? peca.aprovada - peca.lancada : 0;
  if (!peca || quantidade > disponivel) {
    throw new RegraDeNegocio(
      'peca_fora_do_orcamento',
      disponivel > 0
        ? `O cliente aprovou só mais ${disponivel} desta peça. Peça um orçamento complementar.`
        : 'Esta peça não está aprovada. Peça um orçamento complementar.',
      { disponivel },
    );
  }
  return peca;
}
