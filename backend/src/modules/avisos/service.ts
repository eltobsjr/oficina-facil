/**
 * Cada usuário lê e marca só os próprios avisos.
 */

import { NaoEncontrado } from '../../shared/errors/app-error.js';
import { paginaDe, type Paginacao } from '../../shared/paginacao.js';
import type { RepositorioAvisos } from './repository.js';

export interface DependenciasAvisos {
  repo: RepositorioAvisos;
  agora: () => Date;
}

export function criarServicoAvisos({ repo, agora }: DependenciasAvisos) {
  return {
    async listar(usuarioId: string, paginacao: Paginacao) {
      const { itens, total } = await repo.listar(usuarioId, paginacao);
      return paginaDe(
        itens.map((a) => ({
          id: a.id,
          tipo: a.tipo,
          osId: a.osId,
          osNumero: a.osNumero,
          lido: a.lidoEm !== null,
          criadoEm: a.criadoEm.toISOString(),
        })),
        total,
        paginacao,
      );
    },

    async marcarLido(id: string, usuarioId: string) {
      if (!(await repo.marcarLido(id, usuarioId, agora()))) throw new NaoEncontrado('Aviso');
    },
  };
}
