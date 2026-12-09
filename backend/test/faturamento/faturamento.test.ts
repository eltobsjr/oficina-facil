import { describe, expect, it } from 'vitest';
import { resumir } from '../../src/modules/faturamento/service.js';
import { FaturamentoQuerySchema } from '../../src/modules/faturamento/schemas.js';
import { intervalo } from '../../src/shared/periodo.js';

const os = (numero: number, mecanicoNome: string, valores: number[]) => ({
  id: `os-${numero}`,
  numero,
  clienteNome: 'Cliente de teste',
  mecanicoNome,
  entregueEm: new Date('2026-12-09T12:00:00Z'),
  pagamentos: valores.map((valorCentavos, i) => ({
    forma: i ? ('PIX' as const) : ('DINHEIRO' as const),
    valorCentavos,
  })),
  servicos: [{ descricao: 'Alinhamento', quantidade: 2, valorUnitarioCentavos: 3000 }],
});

describe('faturamento (019)', () => {
  it('CA01, CA02 e CA04: total, ticket médio e detalhamento', () => {
    const r = resumir([os(1, 'Davi', [5000, 1000]), os(2, 'Ana', [2001])]);
    expect(r).toMatchObject({ totalCentavos: 8001, quantidade: 2, ticketMedioCentavos: 4001 });
    expect(r.porForma).toEqual([
      { nome: 'DINHEIRO', totalCentavos: 7001 },
      { nome: 'PIX', totalCentavos: 1000 },
    ]);
    expect(r.porMecanico[0]).toEqual({ nome: 'Davi', totalCentavos: 6000 });
    expect(r.porServico).toEqual([{ nome: 'Alinhamento', totalCentavos: 12000 }]);
    expect(r.ordens.map((o) => o.totalCentavos)).toEqual([6000, 2001]);
  });

  it('CA03: sem entregas, tudo zero', () => {
    expect(resumir([])).toMatchObject({ totalCentavos: 0, ticketMedioCentavos: 0, ordens: [] });
  });

  it('o período é o dia inteiro em São Paulo', () => {
    expect(intervalo('2026-12-01', '2026-12-01')).toEqual({
      gte: new Date('2026-12-01T03:00:00Z'),
      lt: new Date('2026-12-02T03:00:00Z'),
    });
  });

  it('recusa período invertido ou data que não existe', () => {
    for (const [de, ate] of [
      ['2026-12-02', '2026-12-01'],
      ['2026-02-30', '2026-03-01'],
    ]) {
      expect(FaturamentoQuerySchema.safeParse({ de, ate }).success).toBe(false);
    }
  });
});
