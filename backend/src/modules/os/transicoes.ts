/**
 * Ciclo de vida da OS (Casos de uso, seção 5). Toda mudança de estado passa por aqui.
 */

import type { StatusOs } from '../../shared/db/prisma.js';
import { RegraDeNegocio } from '../../shared/errors/app-error.js';

const DESTINOS: Record<StatusOs, StatusOs[]> = {
  ABERTA: ['DIAGNOSTICADA', 'CANCELADA'],
  DIAGNOSTICADA: ['AGUARDANDO_APROVACAO', 'CANCELADA'],
  AGUARDANDO_APROVACAO: ['APROVADA', 'DIAGNOSTICADA', 'CANCELADA'],
  APROVADA: ['EM_EXECUCAO', 'CANCELADA'],
  EM_EXECUCAO: ['CONCLUIDA', 'CANCELADA'],
  CONCLUIDA: ['ENTREGUE', 'CANCELADA'],
  ENTREGUE: [],
  CANCELADA: [],
};

/** Barreira de programação: nenhuma gravação cria uma transição fora da tabela. */
export function transicao(de: StatusOs, para: StatusOs): { de: StatusOs; para: StatusOs } {
  if (!DESTINOS[de].includes(para)) throw new Error(`Transição inválida: ${de} -> ${para}`);
  return { de, para };
}

/**
 * 409 com o estado atual quando a OS não está onde a operação precisa. Cada operação diz de qual
 * estado parte, porque há destinos com mais de uma origem.
 */
export function exigirEstado(atual: StatusOs, esperado: StatusOs): void {
  if (atual !== esperado) {
    throw new RegraDeNegocio(
      'estado_invalido',
      `A OS está em ${atual} e não aceita esta operação`,
      { estadoAtual: atual },
    );
  }
}

/** RN05: `ENTREGUE` e `CANCELADA` são terminais. */
export function exigirCancelavel(atual: StatusOs): void {
  if (!DESTINOS[atual].includes('CANCELADA')) {
    throw new RegraDeNegocio('estado_invalido', `A OS está em ${atual} e não pode ser cancelada`, {
      estadoAtual: atual,
    });
  }
}
