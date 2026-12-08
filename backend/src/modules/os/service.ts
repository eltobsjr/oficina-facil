/**
 * Regras do módulo de ordens de serviço (UC07 e a lista simples).
 *
 * A OS nasce `ABERTA` (RN01) e cada veículo tem no máximo uma OS ativa. Cliente ou veículo inativo
 * não abre OS. O mecânico enxerga só a fila da sua etapa, sem documento e telefone do cliente.
 */

import type { Papel, StatusOs } from '../../shared/db/prisma.js';
import { NaoEncontrado, RegraDeNegocio } from '../../shared/errors/app-error.js';
import { paginaDe, type Paginacao } from '../../shared/paginacao.js';
import type { OsRegistro, RepositorioOs, ValidacaoDeAbertura } from './repository.js';

const FILA_DO_MECANICO: StatusOs[] = ['ABERTA', 'APROVADA', 'EM_EXECUCAO'];

function paraResumo(os: OsRegistro) {
  return {
    id: os.id,
    numero: os.numero,
    status: os.status,
    abertaEm: os.abertaEm.toISOString(),
    cliente: { id: os.cliente.id, nome: os.cliente.nome },
    veiculo: os.veiculo,
  };
}

function paraDetalhe(os: OsRegistro, perfil: Papel) {
  return {
    ...paraResumo(os),
    queixa: os.queixa,
    quilometragemEntrada: os.quilometragemEntrada,
    cliente:
      perfil === 'MECANICO' ? { id: os.cliente.id, nome: os.cliente.nome } : { ...os.cliente },
  };
}

function validarAbertura(clienteId: string): ValidacaoDeAbertura {
  return ({ cliente, veiculo, osAtiva }) => {
    if (!cliente) throw new NaoEncontrado('Cliente');
    if (!veiculo || veiculo.clienteId !== clienteId) throw new NaoEncontrado('Veículo');
    if (!cliente.ativo) {
      throw new RegraDeNegocio('cliente_inativo', 'O cliente está inativo. Reative-o antes.');
    }
    if (!veiculo.ativo) {
      throw new RegraDeNegocio('veiculo_inativo', 'O veículo está inativo. Reative-o antes.');
    }
    if (osAtiva) {
      throw new RegraDeNegocio(
        'veiculo_com_os_ativa',
        `Este veículo já tem a OS ${osAtiva.numero} em andamento`,
        { existente: { id: osAtiva.id, numero: osAtiva.numero, status: osAtiva.status } },
      );
    }
  };
}

export interface DependenciasOs {
  repo: RepositorioOs;
  /** Relógio injetável (R15). */
  agora: () => Date;
}

export function criarServicoOs({ repo, agora }: DependenciasOs) {
  return {
    async abrir(
      dados: {
        clienteId: string;
        veiculoId: string;
        queixa: string;
        quilometragemEntrada: number;
      },
      usuario: { id: string; perfil: Papel },
    ) {
      const os = await repo.abrir(
        { ...dados, usuarioId: usuario.id, abertaEm: agora() },
        validarAbertura(dados.clienteId),
      );
      return paraDetalhe(os, usuario.perfil);
    },

    async listar(paginacao: Paginacao, perfil: Papel) {
      const estados = perfil === 'MECANICO' ? FILA_DO_MECANICO : undefined;
      const { itens, total } = await repo.listar({ ...paginacao, estados });
      return paginaDe(itens.map(paraResumo), total, paginacao);
    },

    async detalhar(id: string, perfil: Papel) {
      const os = await repo.buscarPorId(id);
      const foraDaFila = perfil === 'MECANICO' && os && !FILA_DO_MECANICO.includes(os.status);
      if (!os || foraDaFila) throw new NaoEncontrado('Ordem de serviço');
      return paraDetalhe(os, perfil);
    },
  };
}
