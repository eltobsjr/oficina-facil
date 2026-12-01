/**
 * Integração do catálogo e do estoque: unicidade de código, entrada com razão, gatilho de só
 * inserção, saldo nunca negativo e concorrência de baixas na mesma peça (RN07).
 *
 * Só roda com TEST_DATABASE_URL e TEST_DIRECT_URL definidas (regra R19). Cria os próprios dados
 * fictícios (R28) e os remove no fim.
 */

import { PrismaPg } from '@prisma/adapter-pg';
import dotenv from 'dotenv';
import pg from 'pg';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '../../src/generated/prisma/client.js';
import {
  baixarSaldo,
  criarRepositorioPrisma as criarRepoPecas,
  estornarSaldo,
} from '../../src/modules/pecas/repository.js';
import { criarRepositorioPrisma as criarRepoServicos } from '../../src/modules/servicos/repository.js';

dotenv.config({ quiet: true });

const urlApi = process.env['TEST_DATABASE_URL'];
const urlDireta = process.env['TEST_DIRECT_URL'];

describe.skipIf(!urlApi || !urlDireta)('catálogo e estoque (banco de desenvolvimento)', () => {
  const direto = new pg.Client({ connectionString: urlDireta });
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: urlApi ?? '' }) });
  const pecas = criarRepoPecas(() => prisma);
  const servicos = criarRepoServicos(() => prisma);

  const sufixo = randomUUID().replace(/\D/g, '').slice(0, 8).padEnd(8, '0');
  const usuarioId = randomUUID();
  const pecasCriadas: string[] = [];
  const servicosCriados: string[] = [];
  let osId = '';
  let clienteId = '';
  let veiculoId = '';

  async function novaPeca(n: number, saldoInicial = 0) {
    const p = await pecas.criar({
      codigo: `T-${sufixo}-${n}`,
      descricao: `Peça de teste ${n}`,
      precoCentavos: 1000,
      estoqueMinimo: 3,
    });
    pecasCriadas.push(p.id);
    if (saldoInicial > 0) {
      await pecas.registrarEntrada(p.id, {
        quantidade: saldoInicial,
        custoUnitarioCentavos: 500,
        documentoOrigem: 'NF teste',
        usuarioId,
      });
    }
    return p;
  }

  const saldoDe = async (id: string) => (await pecas.buscarPorId(id))!.saldo;

  async function somaDoRazao(id: string) {
    const r = await direto.query<{ soma: number }>(
      `SELECT COALESCE(SUM(CASE tipo WHEN 'BAIXA' THEN -quantidade ELSE quantidade END), 0)::int AS soma
       FROM movimentacoes_estoque WHERE peca_id = $1`,
      [id],
    );
    return r.rows[0]!.soma;
  }

  beforeAll(async () => {
    await direto.connect();
    await direto.query(
      "INSERT INTO auth.users (id, aud, role, email) VALUES ($1, 'authenticated', 'authenticated', $2)",
      [usuarioId, `${usuarioId}@teste.local`],
    );
    await direto.query(
      "INSERT INTO perfis (usuario_id, nome, email, perfil) VALUES ($1, 'Almoxarife de teste', $2, 'ALMOXARIFE')",
      [usuarioId, `${usuarioId}@teste.local`],
    );
    clienteId = (
      await direto.query<{ id: string }>(
        "INSERT INTO clientes (nome, documento, telefone) VALUES ('Cliente de teste', $1, '1100000000') RETURNING id",
        [`00${sufixo}0`],
      )
    ).rows[0]!.id;
    veiculoId = (
      await direto.query<{ id: string }>(
        "INSERT INTO veiculos (cliente_id, placa, marca, modelo, ano, quilometragem) VALUES ($1, $2, 'Marca', 'Modelo', 2015, 1000) RETURNING id",
        [clienteId, `TST${sufixo.slice(0, 4)}`],
      )
    ).rows[0]!.id;
    osId = (
      await direto.query<{ id: string }>(
        `INSERT INTO ordens_servico (cliente_id, veiculo_id, queixa, quilometragem_entrada, status, aberta_por)
         VALUES ($1, $2, 'Teste', 1000, 'EM_EXECUCAO', $3) RETURNING id`,
        [clienteId, veiculoId, usuarioId],
      )
    ).rows[0]!.id;
  });

  afterAll(async () => {
    // O razão é só de inserção (gatilho); a limpeza dos dados de teste roda numa sessão que o
    // ignora, sem tocar o gatilho do banco.
    await direto.query('SET session_replication_role = replica');
    await direto.query('DELETE FROM movimentacoes_estoque WHERE usuario_id = $1', [usuarioId]);
    await direto.query('RESET session_replication_role');
    await direto.query(
      'DELETE FROM itens_orcamento WHERE orcamento_id IN (SELECT id FROM orcamentos WHERE os_id = $1)',
      [osId],
    );
    await direto.query('DELETE FROM orcamentos WHERE os_id = $1', [osId]);
    if (pecasCriadas.length > 0) {
      await direto.query('DELETE FROM pecas WHERE id = ANY($1)', [pecasCriadas]);
    }
    if (servicosCriados.length > 0) {
      await direto.query('DELETE FROM servicos WHERE id = ANY($1)', [servicosCriados]);
    }
    await direto.query('DELETE FROM ordens_servico WHERE id = $1', [osId]);
    await direto.query('DELETE FROM veiculos WHERE id = $1', [veiculoId]);
    await direto.query('DELETE FROM clientes WHERE id = $1', [clienteId]);
    await direto.query('DELETE FROM perfis WHERE usuario_id = $1', [usuarioId]);
    await direto.query('DELETE FROM auth.users WHERE id = $1', [usuarioId]);
    await direto.end();
    await prisma.$disconnect();
  });

  it('código de serviço e de peça são únicos no banco', async () => {
    const s = await servicos.criar({
      codigo: `S-${sufixo}`,
      descricao: 'Serviço de teste',
      valorCentavos: 5000,
      tempoEstimadoMin: 30,
    });
    servicosCriados.push(s.id);
    await expect(
      servicos.criar({
        codigo: s.codigo,
        descricao: 'Outro',
        valorCentavos: 1,
        tempoEstimadoMin: 1,
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
    const p = await novaPeca(1);
    await expect(novaPeca(1)).rejects.toMatchObject({ code: 'P2002' });
    expect(p.saldo).toBe(0);
  });

  it('alterar o preço do serviço não muda o item de um orçamento já montado', async () => {
    const s = await servicos.criar({
      codigo: `O-${sufixo}`,
      descricao: 'Serviço do orçamento',
      valorCentavos: 5000,
      tempoEstimadoMin: 20,
    });
    servicosCriados.push(s.id);
    const orcamento = (
      await direto.query<{ id: string }>(
        `INSERT INTO orcamentos (os_id, subtotal_centavos, total_centavos) VALUES ($1, 5000, 5000) RETURNING id`,
        [osId],
      )
    ).rows[0]!.id;
    await direto.query(
      `INSERT INTO itens_orcamento (orcamento_id, tipo, servico_id, descricao, quantidade, valor_unitario_centavos)
       VALUES ($1, 'SERVICO', $2, 'Serviço do orçamento', 1, 5000)`,
      [orcamento, s.id],
    );

    await servicos.atualizar(s.id, { valorCentavos: 9000 });
    await servicos.inativar(s.id);

    const item = await direto.query<{ valor_unitario_centavos: number }>(
      'SELECT valor_unitario_centavos FROM itens_orcamento WHERE orcamento_id = $1',
      [orcamento],
    );
    expect(item.rows[0]?.valor_unitario_centavos).toBe(5000);
    expect((await servicos.buscarPorId(s.id))?.valorCentavos).toBe(9000);
  });

  it('o banco recusa valor, preço e tempo que não são positivos', async () => {
    await expect(
      servicos.criar({
        codigo: `Z-${sufixo}`,
        descricao: 'Ruim',
        valorCentavos: 0,
        tempoEstimadoMin: 10,
      }),
    ).rejects.toBeDefined();
    await expect(
      pecas.criar({ codigo: `Z-${sufixo}`, descricao: 'Ruim', precoCentavos: 0, estoqueMinimo: 0 }),
    ).rejects.toBeDefined();
  });

  it('a entrada soma ao saldo e grava o razão com responsável e custo', async () => {
    const p = await novaPeca(2);
    const r = await pecas.registrarEntrada(p.id, {
      quantidade: 7,
      custoUnitarioCentavos: 1234,
      documentoOrigem: 'NF 99',
      usuarioId,
    });
    expect(r.peca.saldo).toBe(7);
    expect(r.movimentacao).toMatchObject({
      tipo: 'ENTRADA',
      quantidade: 7,
      custoUnitarioCentavos: 1234,
      documentoOrigem: 'NF 99',
      usuarioId,
    });
    const razao = await pecas.listarMovimentacoes(p.id, { pagina: 1, limite: 10 });
    expect(razao.total).toBe(1);
  });

  it('o saldo bate com o razão depois de entradas, baixa e estorno', async () => {
    const p = await novaPeca(3, 10);
    await prisma.$transaction((tx) =>
      baixarSaldo(tx, { pecaId: p.id, quantidade: 4, osId, usuarioId }),
    );
    await prisma.$transaction((tx) =>
      estornarSaldo(tx, { pecaId: p.id, quantidade: 1, osId, usuarioId }),
    );
    expect(await saldoDe(p.id)).toBe(7);
    expect(await somaDoRazao(p.id)).toBe(7);
  });

  it('baixa maior que o saldo é recusada e não deixa rastro', async () => {
    const p = await novaPeca(4, 2);
    const ok = await prisma.$transaction((tx) =>
      baixarSaldo(tx, { pecaId: p.id, quantidade: 3, osId, usuarioId }),
    );
    expect(ok).toBe(false);
    expect(await saldoDe(p.id)).toBe(2);
    expect((await pecas.listarMovimentacoes(p.id, { pagina: 1, limite: 10 })).total).toBe(1);
  });

  it('o razão não aceita alteração nem remoção (gatilho)', async () => {
    const p = await novaPeca(5, 1);
    await expect(
      direto.query('UPDATE movimentacoes_estoque SET quantidade = 99 WHERE peca_id = $1', [p.id]),
    ).rejects.toBeDefined();
    await expect(
      direto.query('DELETE FROM movimentacoes_estoque WHERE peca_id = $1', [p.id]),
    ).rejects.toBeDefined();
  });

  it('o banco recusa saldo negativo mesmo por fora do serviço', async () => {
    const p = await novaPeca(6, 1);
    await expect(
      direto.query('UPDATE pecas SET saldo = -1 WHERE id = $1', [p.id]),
    ).rejects.toBeDefined();
  });

  it('baixas concorrentes na mesma peça: nunca passam do saldo e o saldo nunca fica negativo', async () => {
    const p = await novaPeca(7, 5);
    const tentativas = Array.from({ length: 12 }, () =>
      prisma.$transaction((tx) =>
        baixarSaldo(tx, { pecaId: p.id, quantidade: 1, osId, usuarioId }),
      ),
    );
    const resultados = await Promise.all(tentativas);
    expect(resultados.filter(Boolean)).toHaveLength(5);
    expect(await saldoDe(p.id)).toBe(0);
    expect(await somaDoRazao(p.id)).toBe(0);
  });

  it('duas baixas disputando a última unidade: só uma vence', async () => {
    const p = await novaPeca(8, 1);
    const [a, b] = await Promise.all([
      prisma.$transaction((tx) =>
        baixarSaldo(tx, { pecaId: p.id, quantidade: 1, osId, usuarioId }),
      ),
      prisma.$transaction((tx) =>
        baixarSaldo(tx, { pecaId: p.id, quantidade: 1, osId, usuarioId }),
      ),
    ]);
    expect([a, b].filter(Boolean)).toHaveLength(1);
    expect(await saldoDe(p.id)).toBe(0);
  });

  it('o filtro de alerta lista só peças ativas abaixo do mínimo', async () => {
    const p = await novaPeca(9, 1);
    const alerta = await pecas.listar({
      pagina: 1,
      limite: 100,
      abaixoDoMinimo: true,
      ativo: true,
    });
    expect(alerta.itens.some((i) => i.id === p.id)).toBe(true);
    await pecas.inativar(p.id);
    const depois = await pecas.listar({ pagina: 1, limite: 100, abaixoDoMinimo: true });
    expect(depois.itens.some((i) => i.id === p.id)).toBe(false);
  });
});
