import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { iniciarApi, type ApiDeTeste } from '../helpers/api.js';
import {
  ClientesEmMemoria,
  OsEmMemoria,
  VeiculosEmMemoria,
  cliente,
  veiculo,
} from '../helpers/cadastros-fakes.js';
import { RepositorioEmMemoria, perfil } from '../helpers/usuarios-fakes.js';

let api: ApiDeTeste;
const clientes = new ClientesEmMemoria();
const veiculos = new VeiculosEmMemoria();
const ordens = new OsEmMemoria(clientes, veiculos);

const dono = cliente();
const carro = veiculo({ clienteId: dono.id, quilometragem: 80000 });

interface CorpoOs {
  id: string;
  numero: number;
  status: string;
  abertaEm: string;
  cliente: Record<string, string>;
  erro: { codigo: string; detalhes?: { existente?: { id: string } } };
  itens: { id: string }[];
}

const abertura = {
  clienteId: dono.id,
  veiculoId: carro.id,
  queixa: 'Barulho no freio',
  quilometragemEntrada: 81000,
};

beforeAll(async () => {
  api = await iniciarApi(
    new RepositorioEmMemoria([
      perfil({ usuarioId: 'atendente', perfil: 'ATENDENTE' }),
      perfil({ usuarioId: 'mecanico', perfil: 'MECANICO' }),
      perfil({ usuarioId: 'almoxarife', perfil: 'ALMOXARIFE' }),
      perfil({ usuarioId: 'gerente', perfil: 'GERENTE' }),
    ]),
    { clientes, veiculos, os: ordens },
  );
});
afterAll(() => api.encerrar());

beforeEach(() => {
  ordens.dados.clear();
  ordens.transicoes.length = 0;
  clientes.dados.set(dono.id, { ...dono });
  veiculos.dados.set(carro.id, { ...carro });
});

async function chamar(quem: string, metodo: string, caminho: string, corpo?: unknown) {
  const r = await api.requisitar(metodo, caminho, { token: await api.token(quem), corpo });
  return { status: r.status, corpo: (await r.json()) as CorpoOs };
}
const abrir = (mudanca: object = {}) =>
  chamar('atendente', 'POST', '/os', { ...abertura, ...mudanca });

describe('abrir OS', () => {
  it('CA01: nasce ABERTA, com número, data e histórico', async () => {
    const r = await abrir();
    expect(r.status).toBe(201);
    expect(r.corpo).toMatchObject({ numero: 1, status: 'ABERTA' });
    expect(Date.parse(r.corpo.abertaEm)).not.toBeNaN();
    expect(ordens.transicoes).toEqual([
      { osId: r.corpo.id, para: 'ABERTA', usuarioId: 'atendente' },
    ]);
  });

  it('CA02: veículo com OS ativa devolve 409 com a OS existente', async () => {
    const primeira = await abrir();
    const r = await abrir();
    expect(r.status).toBe(409);
    expect(r.corpo.erro.codigo).toBe('veiculo_com_os_ativa');
    expect(r.corpo.erro.detalhes?.existente?.id).toBe(primeira.corpo.id);
    expect(ordens.dados.size).toBe(1);
  });

  it.each([
    ['CA03: queixa em branco', { queixa: '   ' }],
    ['CA09: sem quilometragem', { quilometragemEntrada: undefined }],
    ['CA09: quilometragem negativa', { quilometragemEntrada: -1 }],
    ['CA09: quilometragem quebrada', { quilometragemEntrada: 10.5 }],
  ])('%s devolve 422', async (_nome, mudanca) => {
    expect((await abrir(mudanca)).status).toBe(422);
    expect(ordens.dados.size).toBe(0);
  });

  it('CA04: veículo de outro cliente devolve 404', async () => {
    veiculos.dados.set(carro.id, { ...carro, clienteId: cliente().id });
    expect((await abrir()).status).toBe(404);
  });

  it('CA08: cliente inativo devolve 409', async () => {
    clientes.dados.set(dono.id, { ...dono, ativo: false });
    const r = await abrir();
    expect([r.status, r.corpo.erro.codigo]).toEqual([409, 'cliente_inativo']);
  });

  it('CA08: veículo inativo devolve 409', async () => {
    veiculos.dados.set(carro.id, { ...carro, ativo: false });
    const r = await abrir();
    expect([r.status, r.corpo.erro.codigo]).toEqual([409, 'veiculo_inativo']);
  });

  it('CA10: quilometragem menor é aceita e não rebaixa o cadastro', async () => {
    expect((await abrir({ quilometragemEntrada: 100 })).status).toBe(201);
    expect(veiculos.dados.get(carro.id)?.quilometragem).toBe(80000);
  });

  it('CA11: quilometragem maior atualiza o veículo', async () => {
    await abrir();
    expect(veiculos.dados.get(carro.id)?.quilometragem).toBe(81000);
  });

  it.each(['mecanico', 'gerente', 'almoxarife'])('%s não abre OS', async (quem) => {
    expect((await chamar(quem, 'POST', '/os', abertura)).status).toBe(403);
    expect(ordens.dados.size).toBe(0);
  });
});

describe('consultar (CA07)', () => {
  it('lista e detalha; o gerente vê documento e telefone', async () => {
    const { corpo } = await abrir();
    expect((await chamar('gerente', 'GET', '/os')).corpo.itens).toHaveLength(1);
    const detalhe = await chamar('gerente', 'GET', `/os/${corpo.id}`);
    expect(detalhe.corpo.cliente).toMatchObject({
      documento: dono.documento,
      telefone: dono.telefone,
    });
  });

  it('o mecânico não recebe documento nem telefone', async () => {
    const { corpo } = await abrir();
    const detalhe = await chamar('mecanico', 'GET', `/os/${corpo.id}`);
    expect(Object.keys(detalhe.corpo.cliente).sort()).toEqual(['id', 'nome']);
  });

  it('o mecânico só enxerga a fila da sua etapa', async () => {
    const { corpo } = await abrir();
    const os = ordens.dados.get(corpo.id)!;
    ordens.dados.set(os.id, { ...os, status: 'AGUARDANDO_APROVACAO' });
    expect((await chamar('mecanico', 'GET', '/os')).corpo.itens).toHaveLength(0);
    expect((await chamar('mecanico', 'GET', `/os/${os.id}`)).status).toBe(404);
    expect((await chamar('atendente', 'GET', '/os')).corpo.itens).toHaveLength(1);
  });

  it('almoxarife recebe 403 e sem token 401', async () => {
    expect((await chamar('almoxarife', 'GET', '/os')).status).toBe(403);
    expect((await api.requisitar('GET', '/os')).status).toBe(401);
  });
});

describe('diagnóstico (008)', () => {
  const caminho = (id: string) => `/os/${id}/diagnostico`;
  const texto = { texto: 'Pastilhas gastas' };

  it('CA01: leva a DIAGNOSTICADA e registra o mecânico no histórico', async () => {
    const { corpo } = await abrir();
    const r = await chamar('mecanico', 'POST', caminho(corpo.id), texto);
    expect([r.status, r.corpo.status]).toEqual([200, 'DIAGNOSTICADA']);
    expect(ordens.transicoes.at(-1)).toEqual({
      osId: corpo.id,
      para: 'DIAGNOSTICADA',
      usuarioId: 'mecanico',
    });
  });

  it('CA02: fora de ABERTA devolve 409 com o estado atual', async () => {
    const { corpo } = await abrir();
    await chamar('mecanico', 'POST', caminho(corpo.id), texto);
    const r = await chamar('mecanico', 'POST', caminho(corpo.id), texto);
    expect([r.status, r.corpo.erro.codigo]).toEqual([409, 'estado_invalido']);
    expect(r.corpo.erro.detalhes).toEqual({ estadoAtual: 'DIAGNOSTICADA' });
    expect(ordens.transicoes).toHaveLength(2);
  });

  it('CA03: diagnóstico em branco devolve 422', async () => {
    const { corpo } = await abrir();
    expect((await chamar('mecanico', 'POST', caminho(corpo.id), { texto: ' ' })).status).toBe(422);
  });

  it('CA04: o rascunho não muda o estado e só o mecânico o vê', async () => {
    const { corpo } = await abrir();
    const r = await chamar('mecanico', 'PUT', `${caminho(corpo.id)}/rascunho`, texto);
    expect([r.status, r.corpo.status]).toEqual([200, 'ABERTA']);
    const doAtendente = await chamar('atendente', 'GET', `/os/${corpo.id}`);
    expect(doAtendente.corpo).toMatchObject({ diagnostico: null });
  });

  it.each(['atendente', 'gerente', 'almoxarife'])('%s não diagnostica', async (quem) => {
    const { corpo } = await abrir();
    expect((await chamar(quem, 'POST', caminho(corpo.id), texto)).status).toBe(403);
  });
});
