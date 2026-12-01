import { beforeEach, describe, expect, it } from 'vitest';
import { criarServicoPecas } from '../../src/modules/pecas/service.js';
import { PecasEmMemoria, peca } from '../helpers/cadastros-fakes.js';

let repo: PecasEmMemoria;
let svc: ReturnType<typeof criarServicoPecas>;
const existente = peca({ codigo: 'PC-001', saldo: 2, estoqueMinimo: 5 });
const paginacao = { pagina: 1, limite: 20 };

beforeEach(() => {
  repo = new PecasEmMemoria([existente]);
  svc = criarServicoPecas({ repo });
});

const nova = { codigo: 'PC-002', descricao: 'Pastilha', precoCentavos: 12000, estoqueMinimo: 4 };

describe('criar', () => {
  it('nasce com saldo zero (CA01)', async () => {
    expect(await svc.criar(nova)).toMatchObject({ ...nova, saldo: 0, ativo: true });
  });

  it('código repetido devolve 409 com o existente (CA02)', async () => {
    await expect(svc.criar({ ...nova, codigo: 'PC-001' })).rejects.toMatchObject({
      status: 409,
      codigo: 'codigo_duplicado',
      detalhes: { existente: { id: existente.id } },
    });
  });

  it('corrida no mesmo código também devolve 409', async () => {
    repo.concorrenciaNoCodigo = peca({ codigo: 'PC-002' });
    await expect(svc.criar(nova)).rejects.toMatchObject({ status: 409 });
  });
});

describe('alertas (CA06)', () => {
  it('marca abaixoDoMinimo só quando o saldo é menor que o mínimo', async () => {
    const igual = peca({ codigo: 'PC-IGUAL', saldo: 5, estoqueMinimo: 5 });
    const zeroMin = peca({ codigo: 'PC-ZERO', saldo: 0, estoqueMinimo: 0 });
    repo = new PecasEmMemoria([existente, igual, zeroMin]);
    svc = criarServicoPecas({ repo });
    const todas = await svc.listar(paginacao);
    const porCodigo = Object.fromEntries(todas.itens.map((p) => [p.codigo, p.abaixoDoMinimo]));
    expect(porCodigo).toEqual({ 'PC-001': true, 'PC-IGUAL': false, 'PC-ZERO': false });
    const alerta = await svc.listar({ ...paginacao, abaixoDoMinimo: true });
    expect(alerta.itens.map((p) => p.codigo)).toEqual(['PC-001']);
  });
});

describe('alterar', () => {
  it('altera dados sem tocar o saldo (CA04, CA05)', async () => {
    const alterada = await svc.alterar(existente.id, { precoCentavos: 5000 });
    expect(alterada).toMatchObject({ precoCentavos: 5000, saldo: 2 });
  });

  it('código de outra peça devolve 409', async () => {
    await svc.criar(nova);
    await expect(svc.alterar(existente.id, { codigo: 'PC-002' })).rejects.toMatchObject({
      status: 409,
    });
  });
});

describe('entrada no estoque (UC18)', () => {
  const entrada = { quantidade: 10, custoUnitarioCentavos: 2500, documentoOrigem: 'NF 123' };

  it('soma ao saldo e grava a movimentação com o responsável (CA01, CA02)', async () => {
    const r = await svc.registrarEntrada(existente.id, entrada, 'almox-1');
    expect(r.peca.saldo).toBe(12);
    expect(r.movimentacao).toMatchObject({
      tipo: 'ENTRADA',
      quantidade: 10,
      custoUnitarioCentavos: 2500,
      documentoOrigem: 'NF 123',
      usuarioId: 'almox-1',
    });
    expect(r.movimentacao.criadoEm).toBe('2026-12-01T12:00:00.000Z');
  });

  it('peça inexistente devolve 404 (CA04)', async () => {
    await expect(
      svc.registrarEntrada(crypto.randomUUID(), entrada, 'almox-1'),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('peça inativa não recebe entrada', async () => {
    await svc.inativar(existente.id);
    await expect(svc.registrarEntrada(existente.id, entrada, 'a')).rejects.toMatchObject({
      status: 409,
      codigo: 'peca_inativa',
    });
  });

  it('o razão lista da mais recente para a mais antiga', async () => {
    await svc.registrarEntrada(existente.id, entrada, 'a');
    await svc.registrarEntrada(existente.id, { ...entrada, quantidade: 3 }, 'a');
    const razao = await svc.listarMovimentacoes(existente.id, paginacao);
    expect(razao.total).toBe(2);
    expect(razao.itens[0]?.quantidade).toBe(3);
  });
});
