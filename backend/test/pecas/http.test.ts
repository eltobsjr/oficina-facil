import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { iniciarApi, type ApiDeTeste } from '../helpers/api.js';
import {
  ClientesEmMemoria,
  PecasEmMemoria,
  VeiculosEmMemoria,
  peca,
} from '../helpers/cadastros-fakes.js';
import { RepositorioEmMemoria, perfil } from '../helpers/usuarios-fakes.js';

let api: ApiDeTeste;
let pecas: PecasEmMemoria;
const ativa = peca({ codigo: 'PC-001', descricao: 'Filtro de óleo', saldo: 2, estoqueMinimo: 5 });
const inativa = peca({ codigo: 'PC-009', descricao: 'Peça antiga', ativo: false });

beforeAll(async () => {
  pecas = new PecasEmMemoria([ativa, inativa]);
  api = await iniciarApi(
    new RepositorioEmMemoria([
      perfil({ usuarioId: 'atendente', perfil: 'ATENDENTE' }),
      perfil({ usuarioId: 'mecanico', perfil: 'MECANICO' }),
      perfil({ usuarioId: 'almoxarife', perfil: 'ALMOXARIFE' }),
      perfil({ usuarioId: 'gerente', perfil: 'GERENTE' }),
    ]),
    { clientes: new ClientesEmMemoria(), veiculos: new VeiculosEmMemoria(), pecas },
  );
});
afterAll(() => api.encerrar());

const corpoValido = {
  codigo: 'PC-002',
  descricao: 'Pastilha de freio',
  precoCentavos: 12000,
  estoqueMinimo: 4,
};
const entrada = { quantidade: 10, custoUnitarioCentavos: 2500, documentoOrigem: 'NF 123' };

const soAlmoxarife: [string, string, unknown?][] = [
  ['POST', '/pecas', corpoValido],
  ['GET', `/pecas/${ativa.id}`],
  ['PATCH', `/pecas/${ativa.id}`, { descricao: 'Outro' }],
  ['POST', `/pecas/${ativa.id}/inativar`],
  ['POST', `/pecas/${ativa.id}/entradas`, entrada],
  ['GET', `/pecas/${ativa.id}/movimentacoes`],
];

describe('permissões', () => {
  it.each(['atendente', 'mecanico', 'gerente'])(
    '%s não usa as rotas do almoxarife: 403 e nada muda',
    async (quem) => {
      const token = await api.token(quem);
      for (const [metodo, caminho, corpo] of soAlmoxarife) {
        const r = await api.requisitar(metodo, caminho, { token, corpo });
        expect(r.status, `${metodo} ${caminho}`).toBe(403);
      }
      expect(pecas.dados.size).toBe(2);
      expect(pecas.dados.get(ativa.id)?.saldo).toBe(2);
      expect(pecas.razao).toHaveLength(0);
    },
  );

  it('o gerente não lista peças (a lista é de atendente, mecânico e almoxarife)', async () => {
    const r = await api.requisitar('GET', '/pecas', { token: await api.token('gerente') });
    expect(r.status).toBe(403);
  });

  it('sem token recebe 401', async () => {
    for (const [metodo, caminho, corpo] of [['GET', '/pecas'], ...soAlmoxarife] as [
      string,
      string,
      unknown?,
    ][]) {
      expect((await api.requisitar(metodo, caminho, { corpo })).status).toBe(401);
    }
  });
});

describe('listagem', () => {
  it.each(['atendente', 'mecanico'])('%s vê só as peças ativas', async (quem) => {
    const r = await api.requisitar('GET', '/pecas', { token: await api.token(quem) });
    const corpo = (await r.json()) as { itens: { codigo: string }[] };
    expect(r.status).toBe(200);
    expect(corpo.itens.map((p) => p.codigo)).toEqual(['PC-001']);
  });

  it('o almoxarife vê todas, com o alerta de estoque baixo (CA06)', async () => {
    const token = await api.token('almoxarife');
    const r = await api.requisitar('GET', '/pecas', { token });
    const corpo = (await r.json()) as {
      total: number;
      itens: { codigo: string; abaixoDoMinimo: boolean }[];
    };
    expect(corpo.total).toBe(2);
    expect(corpo.itens.find((p) => p.codigo === 'PC-001')?.abaixoDoMinimo).toBe(true);
    const alerta = (await (
      await api.requisitar('GET', '/pecas?abaixoDoMinimo=true', { token })
    ).json()) as { itens: { codigo: string }[] };
    expect(alerta.itens.map((p) => p.codigo)).toEqual(['PC-001']);
  });

  it('busca por código ou descrição (CA04)', async () => {
    const token = await api.token('almoxarife');
    const r = await api.requisitar('GET', '/pecas?q=filtro', { token });
    expect(((await r.json()) as { total: number }).total).toBe(1);
  });
});

describe('almoxarife', () => {
  let token: string;
  beforeAll(async () => {
    token = await api.token('almoxarife');
  });

  it('cadastra a peça com saldo zero (CA01)', async () => {
    const r = await api.requisitar('POST', '/pecas', { token, corpo: corpoValido });
    expect(r.status).toBe(201);
    expect(await r.json()).toMatchObject({ ...corpoValido, saldo: 0, ativo: true });
  });

  it('não aceita informar o saldo ao cadastrar (RN07)', async () => {
    const r = await api.requisitar('POST', '/pecas', {
      token,
      corpo: { ...corpoValido, codigo: 'PC-X', saldo: 99 },
    });
    expect(r.status).toBe(422);
  });

  it('código duplicado: 409 com o existente (CA02)', async () => {
    const r = await api.requisitar('POST', '/pecas', {
      token,
      corpo: { ...corpoValido, codigo: 'PC-001' },
    });
    expect(r.status).toBe(409);
    const corpo = (await r.json()) as { erro: { detalhes: { existente: { id: string } } } };
    expect(corpo.erro.detalhes.existente.id).toBe(ativa.id);
  });

  it.each([0, -1, 10.5])('preço %s é recusado com 422 (CA03)', async (precoCentavos) => {
    const r = await api.requisitar('POST', '/pecas', {
      token,
      corpo: { ...corpoValido, codigo: 'PC-X', precoCentavos },
    });
    expect(r.status).toBe(422);
  });

  it('editar nunca muda o saldo: mandar `saldo` é 422 (CA05)', async () => {
    const r = await api.requisitar('PATCH', `/pecas/${ativa.id}`, { token, corpo: { saldo: 500 } });
    expect(r.status).toBe(422);
    expect(pecas.dados.get(ativa.id)?.saldo).toBe(2);
  });

  it('altera preço e descrição (CA04)', async () => {
    const r = await api.requisitar('PATCH', `/pecas/${ativa.id}`, {
      token,
      corpo: { precoCentavos: 5000 },
    });
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ precoCentavos: 5000, saldo: 2 });
  });

  it('registra a entrada: soma ao saldo e grava o razão (UC18 CA01, CA02)', async () => {
    const r = await api.requisitar('POST', `/pecas/${ativa.id}/entradas`, {
      token,
      corpo: entrada,
    });
    expect(r.status).toBe(201);
    const corpo = (await r.json()) as {
      peca: { saldo: number; abaixoDoMinimo: boolean };
      movimentacao: { tipo: string; usuarioId: string; criadoEm: string };
    };
    expect(corpo.peca.saldo).toBe(12);
    expect(corpo.peca.abaixoDoMinimo).toBe(false);
    expect(corpo.movimentacao).toMatchObject({ tipo: 'ENTRADA', usuarioId: 'almoxarife' });

    const razao = (await (
      await api.requisitar('GET', `/pecas/${ativa.id}/movimentacoes`, { token })
    ).json()) as { total: number; itens: { quantidade: number }[] };
    expect(razao.total).toBe(1);
    expect(razao.itens[0]?.quantidade).toBe(10);
  });

  it.each([0, -5, 1.5])(
    'quantidade %s é recusada e o saldo não muda (UC18 CA03)',
    async (quantidade) => {
      const antes = pecas.dados.get(ativa.id)?.saldo;
      const r = await api.requisitar('POST', `/pecas/${ativa.id}/entradas`, {
        token,
        corpo: { ...entrada, quantidade },
      });
      expect(r.status).toBe(422);
      expect(pecas.dados.get(ativa.id)?.saldo).toBe(antes);
    },
  );

  it('entrada sem nota de origem ou com custo decimal é recusada', async () => {
    for (const corpo of [
      { quantidade: 1, custoUnitarioCentavos: 100 },
      { ...entrada, custoUnitarioCentavos: 10.5 },
    ]) {
      const r = await api.requisitar('POST', `/pecas/${ativa.id}/entradas`, { token, corpo });
      expect(r.status).toBe(422);
    }
  });

  it('entrada em peça inexistente: 404 (UC18 CA04); inativa: 409', async () => {
    expect(
      (
        await api.requisitar('POST', `/pecas/${crypto.randomUUID()}/entradas`, {
          token,
          corpo: entrada,
        })
      ).status,
    ).toBe(404);
    expect(
      (await api.requisitar('POST', `/pecas/${inativa.id}/entradas`, { token, corpo: entrada }))
        .status,
    ).toBe(409);
  });

  it('inativa a peça, que some da lista do atendente', async () => {
    expect((await api.requisitar('POST', `/pecas/${ativa.id}/inativar`, { token })).status).toBe(
      200,
    );
    const lista = (await (
      await api.requisitar('GET', '/pecas', { token: await api.token('atendente') })
    ).json()) as { itens: { id: string }[] };
    expect(lista.itens.map((p) => p.id)).not.toContain(ativa.id);
  });
});
