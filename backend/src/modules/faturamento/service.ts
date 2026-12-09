/** UC19: o que entrou no período, pela data de entrega. */

import type { OsEntregue, RepositorioFaturamento } from './repository.js';

function somarPor<T>(itens: T[], nome: (i: T) => string, valor: (i: T) => number) {
  const grupos = new Map<string, number>();
  for (const item of itens) grupos.set(nome(item), (grupos.get(nome(item)) ?? 0) + valor(item));
  return [...grupos]
    .map(([chave, totalCentavos]) => ({ nome: chave, totalCentavos }))
    .sort((a, b) => b.totalCentavos - a.totalCentavos);
}

const pago = (os: OsEntregue) => os.pagamentos.reduce((s, p) => s + p.valorCentavos, 0);

export function resumir(ordens: OsEntregue[]) {
  const totalCentavos = ordens.reduce((s, os) => s + pago(os), 0);
  return {
    totalCentavos,
    quantidade: ordens.length,
    ticketMedioCentavos: ordens.length ? Math.round(totalCentavos / ordens.length) : 0,
    porForma: somarPor(
      ordens.flatMap((os) => os.pagamentos),
      (p) => p.forma,
      (p) => p.valorCentavos,
    ),
    porMecanico: somarPor(ordens, (os) => os.mecanicoNome ?? 'Sem mecânico', pago),
    porServico: somarPor(
      ordens.flatMap((os) => os.servicos),
      (s) => s.descricao,
      (s) => s.quantidade * s.valorUnitarioCentavos,
    ),
    ordens: ordens.map((os) => ({
      id: os.id,
      numero: os.numero,
      clienteNome: os.clienteNome,
      totalCentavos: pago(os),
      entregueEm: os.entregueEm.toISOString(),
    })),
  };
}

export interface DependenciasFaturamento {
  repo: RepositorioFaturamento;
}

export function criarServicoFaturamento({ repo }: DependenciasFaturamento) {
  return {
    consultar: async (de: string, ate: string) => resumir(await repo.entregues(de, ate)),
  };
}
