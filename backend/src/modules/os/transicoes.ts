/**
 * Ciclo de vida da OS (Casos de uso, seção 5). Toda mudança de estado passa por aqui.
 */

import type { StatusOs } from '../../shared/db/prisma.js';
import { RegraDeNegocio } from '../../shared/errors/app-error.js';

const DESTINOS: Record<StatusOs, StatusOs[]> = {
  ABERTA: ['DIAGNOSTICADA', 'CANCELADA'],
  DIAGNOSTICADA: ['AGUARDANDO_APROVACAO', 'CANCELADA'],
  AGUARDANDO_APROVACAO: ['APROVADA', 'CANCELADA'],
  APROVADA: ['EM_EXECUCAO', 'CANCELADA'],
  EM_EXECUCAO: ['CONCLUIDA', 'CANCELADA'],
  CONCLUIDA: ['ENTREGUE', 'CANCELADA'],
  ENTREGUE: [],
  CANCELADA: [],
};

export function podeTransitar(de: StatusOs, para: StatusOs): boolean {
  return DESTINOS[de].includes(para);
}

/** 409 com o estado atual quando a OS não está onde a operação precisa. */
export function exigirTransicao(de: StatusOs, para: StatusOs): void {
  if (!podeTransitar(de, para)) {
    throw new RegraDeNegocio('estado_invalido', `A OS está em ${de} e não aceita esta operação`, {
      estadoAtual: de,
    });
  }
}
