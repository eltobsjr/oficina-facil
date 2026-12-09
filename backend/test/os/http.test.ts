import { vi, afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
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

  it('CA05: guarda os itens indicados e recusa item inexistente', async () => {
    const id = '5b1e9c3a-2f4d-4e8a-9c1b-7a6d0e2f4b93';
    ordens.catalogo = [
      { tipo: 'PECA', id, descricao: 'Pastilha', valorCentavos: 5000, ativo: true },
    ];
    const { corpo } = await abrir();
    const itens = [{ tipo: 'PECA', id, quantidade: 2 }];
    const invalido = await chamar('mecanico', 'POST', caminho(corpo.id), {
      ...texto,
      itens: [{ ...itens[0], tipo: 'SERVICO' }],
    });
    expect(invalido.status).toBe(404);
    const r = await chamar('mecanico', 'POST', caminho(corpo.id), { ...texto, itens });
    expect(r.corpo).toMatchObject({
      diagnostico: { itens: [{ ...itens[0], descricao: 'Pastilha' }] },
    });
    ordens.catalogo = [];
  });

  it.each(['atendente', 'gerente', 'almoxarife'])('%s não diagnostica', async (quem) => {
    const { corpo } = await abrir();
    expect((await chamar(quem, 'POST', caminho(corpo.id), texto)).status).toBe(403);
  });
});

describe('orçamento (009)', () => {
  const servicoId = '7f0c2f4e-1d2a-4a53-9a55-0d6f1c2b3a41';
  const pecaId = '2a9d6b1c-8e4f-4c2a-b7d1-5e3f9a0c6d72';
  const itens = [
    { tipo: 'SERVICO', id: servicoId, quantidade: 1 },
    { tipo: 'PECA', id: pecaId, quantidade: 2 },
  ];

  beforeEach(() => {
    ordens.autorizacoes = [];
    ordens.catalogo = [
      { tipo: 'SERVICO', id: servicoId, descricao: 'Revisão', valorCentavos: 10000, ativo: true },
      { tipo: 'PECA', id: pecaId, descricao: 'Pastilha', valorCentavos: 5000, ativo: true },
    ];
  });

  async function diagnosticada() {
    const { corpo } = await abrir();
    await chamar('mecanico', 'POST', `/os/${corpo.id}/diagnostico`, { texto: 'Freios' });
    return corpo.id;
  }
  const orcar = (id: string, descontoCentavos = 0, lista: object[] = itens) =>
    chamar('atendente', 'PUT', `/os/${id}/orcamento`, { itens: lista, descontoCentavos });
  const confirmar = (id: string) => chamar('atendente', 'POST', `/os/${id}/orcamento/confirmar`);

  it('CA02 e CA04: calcula no servidor e aceita desconto de 10% direto', async () => {
    const id = await diagnosticada();
    const r = await orcar(id, 2000);
    expect(r.corpo).toMatchObject({
      orcamento: { subtotalCentavos: 20000, descontoCentavos: 2000, totalCentavos: 18000 },
    });
    const confirmado = await confirmar(id);
    expect([confirmado.status, confirmado.corpo.status]).toEqual([200, 'AGUARDANDO_APROVACAO']);
  });

  it('CA06: um centavo acima de 10% sem autorização é recusado', async () => {
    const id = await diagnosticada();
    await orcar(id, 2001);
    const r = await confirmar(id);
    expect([r.status, r.corpo.erro.codigo]).toEqual([409, 'desconto_sem_autorizacao']);
    expect(ordens.dados.get(id)?.status).toBe('DIAGNOSTICADA');
  });

  it('aceita o desconto autorizado e recusa se o orçamento mudou depois', async () => {
    const id = await diagnosticada();
    await orcar(id, 5000);
    ordens.autorizacoes = [
      { status: 'APROVADA', subtotalCentavosRef: 15000, descontoAutorizadoCentavos: 5000 },
    ];
    expect((await confirmar(id)).status).toBe(409);
    ordens.autorizacoes = [
      { status: 'APROVADA', subtotalCentavosRef: 20000, descontoAutorizadoCentavos: 5000 },
    ];
    expect((await confirmar(id)).status).toBe(200);
  });

  it('CA03: sem itens é 422 no rascunho e 409 na confirmação', async () => {
    const id = await diagnosticada();
    expect((await orcar(id, 0, [])).status).toBe(422);
    expect((await confirmar(id)).corpo.erro.codigo).toBe('orcamento_vazio');
  });

  it('o item mantém o preço da época e item novo inativo é recusado', async () => {
    const id = await diagnosticada();
    await orcar(id);
    ordens.catalogo = ordens.catalogo.map((c) => ({ ...c, valorCentavos: 99999 }));
    expect((await orcar(id)).corpo).toMatchObject({ orcamento: { subtotalCentavos: 20000 } });
    await orcar(id, 0, [itens[0]!]);
    ordens.catalogo = ordens.catalogo.map((c) => ({ ...c, ativo: false }));
    expect((await orcar(id)).corpo.erro.codigo).toBe('item_inativo');
  });

  it('desconto acima do subtotal e item repetido são recusados', async () => {
    const id = await diagnosticada();
    expect((await orcar(id, 20001)).corpo.erro.codigo).toBe('desconto_maior_que_subtotal');
    expect((await orcar(id, 0, [itens[0]!, itens[0]!])).status).toBe(422);
  });

  it('CA01: só com a OS DIAGNOSTICADA', async () => {
    const { corpo } = await abrir();
    expect((await orcar(corpo.id)).corpo.erro.codigo).toBe('estado_invalido');
  });

  it.each(['mecanico', 'gerente', 'almoxarife'])('%s não orça', async (quem) => {
    const id = await diagnosticada();
    const r = await chamar(quem, 'PUT', `/os/${id}/orcamento`, { itens, descontoCentavos: 0 });
    expect(r.status).toBe(403);
  });
});

describe('autorização de desconto (010)', () => {
  const servicoId = '7f0c2f4e-1d2a-4a53-9a55-0d6f1c2b3a41';
  const itens = [{ tipo: 'SERVICO', id: servicoId, quantidade: 2 }];
  type Pedido = { id: string; decidivel: boolean };

  beforeEach(() => {
    ordens.pedidos = [];
    ordens.autorizacoes = [];
    ordens.avisos.length = 0;
    ordens.catalogo = [
      { tipo: 'SERVICO', id: servicoId, descricao: 'Revisão', valorCentavos: 10000, ativo: true },
    ];
  });

  async function comDesconto(descontoCentavos: number) {
    const { corpo } = await abrir();
    await chamar('mecanico', 'POST', `/os/${corpo.id}/diagnostico`, { texto: 'Freios' });
    await chamar('atendente', 'PUT', `/os/${corpo.id}/orcamento`, { itens, descontoCentavos });
    return corpo.id;
  }
  const pedir = (id: string) =>
    chamar('atendente', 'POST', `/os/${id}/orcamento/solicitacao-desconto`);
  const confirmar = (id: string) => chamar('atendente', 'POST', `/os/${id}/orcamento/confirmar`);
  const decidir = (corpo: object, quem = 'gerente') =>
    chamar(quem, 'POST', `/solicitacoes-desconto/${ordens.pedidos[0]!.id}/decisao`, corpo);

  it('CA01 e CA08: nasce PENDENTE, avisa e não duplica', async () => {
    const id = await comDesconto(5000);
    expect((await pedir(id)).status).toBe(200);
    expect(ordens.avisos).toEqual(['DESCONTO_PENDENTE']);
    expect((await pedir(id)).corpo.erro.codigo).toBe('desconto_ja_solicitado');
  });

  it('desconto de até 10% não pede autorização', async () => {
    const id = await comDesconto(2000);
    expect((await pedir(id)).corpo.erro.codigo).toBe('desconto_nao_exige_autorizacao');
  });

  it('CA02, CA03 e CA07: aprova valor menor, ajusta o orçamento e libera', async () => {
    const id = await comDesconto(5000);
    await pedir(id);
    expect((await decidir({ aprovar: true, descontoAutorizadoCentavos: 6000 })).status).toBe(409);
    const r = await decidir({ aprovar: true, descontoAutorizadoCentavos: 3000 });
    expect(r.corpo).toMatchObject({ status: 'APROVADA', descontoAutorizadoCentavos: 3000 });
    expect(ordens.dados.get(id)?.orcamento?.totalCentavos).toBe(17000);
    expect(ordens.avisos.at(-1)).toBe('DESCONTO_DECIDIDO');
    expect((await confirmar(id)).status).toBe(200);
  });

  it.each(['atendente', 'mecanico', 'almoxarife'])('CA04: %s não decide', async (quem) => {
    const id = await comDesconto(5000);
    await pedir(id);
    expect((await decidir({ aprovar: true }, quem)).status).toBe(403);
  });

  it('CA05: orçamento alterado invalida o pedido', async () => {
    const id = await comDesconto(5000);
    await pedir(id);
    await chamar('atendente', 'PUT', `/os/${id}/orcamento`, { itens, descontoCentavos: 4000 });
    const lista = await chamar('gerente', 'GET', '/solicitacoes-desconto');
    expect((lista.corpo.itens as unknown as Pedido[])[0]?.decidivel).toBe(false);
    expect((await decidir({ aprovar: true })).corpo.erro.codigo).toBe('solicitacao_desatualizada');
  });

  it('CA06: recusado continua exigindo autorização', async () => {
    const id = await comDesconto(5000);
    await pedir(id);
    expect((await decidir({ aprovar: false })).corpo).toMatchObject({ status: 'RECUSADA' });
    expect((await confirmar(id)).status).toBe(409);
  });
});

describe('resposta do cliente (011)', () => {
  const servicoId = '7f0c2f4e-1d2a-4a53-9a55-0d6f1c2b3a41';
  const total = 10000;
  const orcamento = {
    itens: [{ tipo: 'SERVICO', id: servicoId, quantidade: 1 }],
    descontoCentavos: 0,
  };

  beforeEach(() => {
    ordens.autorizacoes = [];
    ordens.respostas.length = 0;
    ordens.catalogo = [
      { tipo: 'SERVICO', id: servicoId, descricao: 'Revisão', valorCentavos: 10000, ativo: true },
    ];
  });

  async function aguardando() {
    const { corpo } = await abrir();
    await chamar('mecanico', 'POST', `/os/${corpo.id}/diagnostico`, { texto: 'Freios' });
    await chamar('atendente', 'PUT', `/os/${corpo.id}/orcamento`, orcamento);
    await chamar('atendente', 'POST', `/os/${corpo.id}/orcamento/confirmar`);
    return corpo.id;
  }
  const responder = (id: string, corpo: object, quem = 'atendente') =>
    chamar(quem, 'POST', `/os/${id}/aprovacao`, { totalCentavos: total, ...corpo });

  it('CA01: aprovação leva a APROVADA com a forma de contato', async () => {
    const id = await aguardando();
    const r = await responder(id, { resultado: 'APROVADA', canal: 'TELEFONE' });
    expect([r.status, r.corpo.status]).toEqual([200, 'APROVADA']);
    expect(ordens.respostas).toEqual([
      { resultado: 'APROVADA', canal: 'TELEFONE', totalCentavos: total },
    ]);
  });

  it('CA02: recusa exige motivo e cancela', async () => {
    const id = await aguardando();
    expect((await responder(id, { resultado: 'RECUSADA', canal: 'BALCAO' })).status).toBe(422);
    const r = await responder(id, { resultado: 'RECUSADA', canal: 'BALCAO', motivo: 'Caro' });
    expect(r.corpo.status).toBe('CANCELADA');
  });

  it('CA04: aguardando aprovação, nem orçamento nem diagnóstico mudam', async () => {
    const id = await aguardando();
    const r = await chamar('atendente', 'PUT', `/os/${id}/orcamento`, orcamento);
    expect([r.status, r.corpo.erro.codigo]).toEqual([409, 'estado_invalido']);
    const d = await chamar('mecanico', 'POST', `/os/${id}/diagnostico`, { texto: 'Outro' });
    expect(d.status).toBe(409);
  });

  it('CA06: não aprova um total que já mudou', async () => {
    const id = await aguardando();
    const r = await responder(id, { resultado: 'APROVADA', canal: 'BALCAO', totalCentavos: 1 });
    expect([r.status, r.corpo.erro.codigo]).toEqual([409, 'orcamento_alterado']);
  });

  it('CA05: a revisão reabre o orçamento', async () => {
    const id = await aguardando();
    const r = await chamar('atendente', 'POST', `/os/${id}/orcamento/revisao`);
    expect(r.corpo.status).toBe('DIAGNOSTICADA');
    expect((await chamar('atendente', 'PUT', `/os/${id}/orcamento`, orcamento)).status).toBe(200);
  });

  it.each(['mecanico', 'gerente', 'almoxarife'])('%s não registra a resposta', async (quem) => {
    const id = await aguardando();
    const r = await responder(id, { resultado: 'APROVADA', canal: 'BALCAO' }, quem);
    expect(r.status).toBe(403);
  });
});

describe('execução e complemento (012)', () => {
  const servicoId = '7f0c2f4e-1d2a-4a53-9a55-0d6f1c2b3a41';
  const itens = [{ tipo: 'SERVICO', id: servicoId, quantidade: 1 }];
  type Com = { complementos: { id: string; situacao: string; totalCentavos: number }[] };

  beforeEach(() => {
    ordens.pedidos = [];
    ordens.autorizacoes = [];
    ordens.avisos.length = 0;
    ordens.catalogo = [
      { tipo: 'SERVICO', id: servicoId, descricao: 'Revisão', valorCentavos: 10000, ativo: true },
    ];
  });

  async function aprovada() {
    const { corpo } = await abrir();
    const id = corpo.id;
    await chamar('mecanico', 'POST', `/os/${id}/diagnostico`, { texto: 'Freios' });
    await chamar('atendente', 'PUT', `/os/${id}/orcamento`, { itens, descontoCentavos: 0 });
    await chamar('atendente', 'POST', `/os/${id}/orcamento/confirmar`);
    await chamar('atendente', 'POST', `/os/${id}/aprovacao`, {
      resultado: 'APROVADA',
      canal: 'BALCAO',
      totalCentavos: 10000,
    });
    return id;
  }
  const iniciar = (id: string) => chamar('mecanico', 'POST', `/os/${id}/execucao`);
  async function pedir(id: string) {
    const r = await chamar('mecanico', 'POST', `/os/${id}/complementos`, {
      texto: 'Disco empenado',
      itens,
    });
    return { ...r, complemento: (r.corpo as unknown as Com).complementos?.at(-1) };
  }

  it('CA01 e CA02: só a OS aprovada inicia', async () => {
    const { corpo } = await abrir();
    expect((await iniciar(corpo.id)).status).toBe(409);
    ordens.dados.clear();
    const id = await aprovada();
    expect((await iniciar(id)).corpo.status).toBe('EM_EXECUCAO');
  });

  it('CA03: anota o andamento', async () => {
    const id = await aprovada();
    await iniciar(id);
    const r = await chamar('mecanico', 'POST', `/os/${id}/observacoes`, { texto: 'Desmontado' });
    expect(r.corpo).toMatchObject({ observacoes: [{ texto: 'Desmontado' }] });
  });

  it('CA05 e CA07: um complemento pendente por vez, com aviso', async () => {
    const id = await aprovada();
    await iniciar(id);
    const primeiro = await pedir(id);
    expect(primeiro.corpo.status).toBe('EM_EXECUCAO');
    expect(ordens.avisos).toEqual(['COMPLEMENTO_PEDIDO']);
    expect((await pedir(id)).corpo.erro.codigo).toBe('complemento_pendente');
  });

  it('CA06: desconto alto exige o gerente; recusar não', async () => {
    const id = await aprovada();
    await iniciar(id);
    const { complemento } = await pedir(id);
    const base = `/os/${id}/complementos/${complemento!.id}`;
    await chamar('atendente', 'PUT', base, { itens, descontoCentavos: 5000 });
    const responder = (resultado: string, motivo?: string) =>
      chamar('atendente', 'POST', `${base}/resposta`, {
        resultado,
        canal: 'BALCAO',
        motivo,
        totalCentavos: 5000,
      });
    expect((await responder('APROVADA')).corpo.erro.codigo).toBe('desconto_sem_autorizacao');

    await chamar('atendente', 'POST', `${base}/solicitacao-desconto`);
    const decisao = `/solicitacoes-desconto/${ordens.pedidos[0]!.id}/decisao`;
    expect((await chamar('gerente', 'POST', decisao, { aprovar: true })).status).toBe(200);
    const r = await responder('APROVADA');
    expect((r.corpo as unknown as Com).complementos[0]).toMatchObject({
      situacao: 'APROVADO',
      totalCentavos: 5000,
    });
    expect((await responder('RECUSADA', 'Mudou')).corpo.erro.codigo).toBe(
      'complemento_ja_respondido',
    );
  });

  it('o atendente não inicia e o mecânico não responde', async () => {
    const id = await aprovada();
    expect((await chamar('atendente', 'POST', `/os/${id}/execucao`)).status).toBe(403);
    await iniciar(id);
    const { complemento } = await pedir(id);
    const r = await chamar(
      'mecanico',
      'POST',
      `/os/${id}/complementos/${complemento!.id}/resposta`,
      {
        resultado: 'APROVADA',
        canal: 'BALCAO',
        totalCentavos: 10000,
      },
    );
    expect(r.status).toBe(403);
  });
});

describe('peças usadas (013)', () => {
  const pecaId = '5a1d9b2e-7c44-4f0e-9a3b-2d6c8e1f4a77';

  beforeEach(() => {
    ordens.avisos.length = 0;
    ordens.saldos.clear();
    ordens.saldos.set(pecaId, 10);
    ordens.catalogo = [
      { tipo: 'PECA', id: pecaId, descricao: 'Pastilha', valorCentavos: 5000, ativo: true },
    ];
  });

  type Com = { pecasUsadas: { id: string }[]; pecasAprovadas: { lancada: number }[] };

  async function emExecucao() {
    const { corpo } = await abrir();
    const id = corpo.id;
    const itens = [{ tipo: 'PECA', id: pecaId, quantidade: 2 }];
    await chamar('mecanico', 'POST', `/os/${id}/diagnostico`, { texto: 'Freios' });
    await chamar('atendente', 'PUT', `/os/${id}/orcamento`, { itens, descontoCentavos: 0 });
    await chamar('atendente', 'POST', `/os/${id}/orcamento/confirmar`);
    await chamar('atendente', 'POST', `/os/${id}/aprovacao`, {
      resultado: 'APROVADA',
      canal: 'BALCAO',
      totalCentavos: 10000,
    });
    await chamar('mecanico', 'POST', `/os/${id}/execucao`);
    return id;
  }
  const lancar = (id: string, quantidade: number, quem = 'mecanico') =>
    chamar(quem, 'POST', `/os/${id}/pecas-usadas`, { pecaId, quantidade });

  it('CA01: lança e baixa o saldo', async () => {
    const id = await emExecucao();
    const r = await lancar(id, 2);
    expect((r.corpo as unknown as Com).pecasAprovadas[0]!.lancada).toBe(2);
    expect(ordens.saldos.get(pecaId)).toBe(8);
  });

  it('CA02: sem saldo recusa e avisa o almoxarife', async () => {
    const id = await emExecucao();
    ordens.saldos.set(pecaId, 1);
    const r = await lancar(id, 2);
    expect([r.status, r.corpo.erro.codigo]).toEqual([409, 'saldo_insuficiente']);
    expect(ordens.avisos).toContain('SALDO_INSUFICIENTE');
  });

  it('CA03: não passa da quantidade aprovada', async () => {
    const id = await emExecucao();
    await lancar(id, 1);
    const r = await lancar(id, 2);
    expect([r.status, r.corpo.erro.codigo]).toEqual([409, 'peca_fora_do_orcamento']);
    expect(ordens.saldos.get(pecaId)).toBe(9);
  });

  it('CA04: remover devolve o saldo', async () => {
    const id = await emExecucao();
    const usada = (await lancar(id, 2)).corpo as unknown as Com;
    const alvo = `/os/${id}/pecas-usadas/${usada.pecasUsadas[0]!.id}`;
    expect((await chamar('mecanico', 'DELETE', alvo)).status).toBe(200);
    expect(ordens.saldos.get(pecaId)).toBe(10);
    expect((await chamar('mecanico', 'DELETE', alvo)).status).toBe(404);
  });

  it.each(['atendente', 'gerente', 'almoxarife'])('%s não lança peça', async (quem) => {
    const id = await emExecucao();
    expect((await lancar(id, 1, quem)).status).toBe(403);
  });
});

describe('concluir, entregar e cancelar (014, 015, 017)', () => {
  const pecaId = '5a1d9b2e-7c44-4f0e-9a3b-2d6c8e1f4a77';
  const itens = [{ tipo: 'PECA', id: pecaId, quantidade: 2 }];

  beforeEach(() => {
    ordens.avisos.length = 0;
    ordens.saldos.clear();
    ordens.saldos.set(pecaId, 10);
    ordens.catalogo = [
      { tipo: 'PECA', id: pecaId, descricao: 'Pastilha', valorCentavos: 5000, ativo: true },
    ];
  });

  type Com = {
    pecasUsadas: { id: string }[];
    complementos: { id: string }[];
    totalAPagarCentavos: number;
  };

  async function emExecucao() {
    const { corpo } = await abrir();
    const id = corpo.id;
    await chamar('mecanico', 'POST', `/os/${id}/diagnostico`, { texto: 'Freios' });
    await chamar('atendente', 'PUT', `/os/${id}/orcamento`, { itens, descontoCentavos: 0 });
    await chamar('atendente', 'POST', `/os/${id}/orcamento/confirmar`);
    await chamar('atendente', 'POST', `/os/${id}/aprovacao`, {
      resultado: 'APROVADA',
      canal: 'BALCAO',
      totalCentavos: 10000,
    });
    await chamar('mecanico', 'POST', `/os/${id}/execucao`);
    return id;
  }
  const concluir = (id: string, quem = 'mecanico') => chamar(quem, 'POST', `/os/${id}/concluir`);
  const entregar = (id: string, ...valores: number[]) =>
    chamar('atendente', 'POST', `/os/${id}/entregar`, {
      pagamentos: valores.map((valorCentavos) => ({ forma: 'PIX', valorCentavos })),
    });
  const cancelar = (id: string, corpo: object = { motivo: 'Desistiu' }, quem = 'gerente') =>
    chamar(quem, 'POST', `/os/${id}/cancelar`, corpo);

  it('014 CA01 e CA02: conclui e avisa o atendente', async () => {
    const id = await emExecucao();
    expect((await concluir(id)).corpo.status).toBe('CONCLUIDA');
    expect(ordens.avisos).toContain('OS_CONCLUIDA');
    expect((await concluir(id)).status).toBe(409);
  });

  it('014 CA04: não conclui com complemento pendente', async () => {
    const id = await emExecucao();
    await chamar('mecanico', 'POST', `/os/${id}/complementos`, { texto: 'Extra', itens });
    expect((await concluir(id)).corpo.erro.codigo).toBe('complemento_pendente');
  });

  it('015 CA01, CA03 e CA06: só entrega com a soma exata', async () => {
    const id = await emExecucao();
    await concluir(id);
    for (const valores of [[9999], [10001], []]) {
      const r = await entregar(id, ...valores);
      expect(r.corpo.erro.codigo).toBe('pagamento_diferente_do_total');
    }
    const r = await entregar(id, 4000, 6000);
    expect(r.corpo.status).toBe('ENTREGUE');
    expect(r.corpo).toMatchObject({ pagamentos: [{ valorCentavos: 4000 }, { forma: 'PIX' }] });
  });

  it('015 CA04 e CA05: fora de CONCLUIDA não entrega, e ENTREGUE é final', async () => {
    const id = await emExecucao();
    expect((await entregar(id, 10000)).status).toBe(409);
    await concluir(id);
    await entregar(id, 10000);
    expect((await entregar(id, 10000)).status).toBe(409);
    expect((await cancelar(id)).corpo.erro.codigo).toBe('estado_invalido');
  });

  it('017 CA02 e CA04: motivo obrigatório; mecânico não cancela', async () => {
    const id = await emExecucao();
    expect((await cancelar(id, { motivo: ' ' })).status).toBe(422);
    expect((await cancelar(id, { motivo: 'x' }, 'mecanico')).status).toBe(403);
    expect((await cancelar(id, { motivo: 'x' }, 'atendente')).corpo.status).toBe('CANCELADA');
    expect((await cancelar(id)).status).toBe(409);
  });

  it.each([
    [false, 10],
    [true, 8],
  ])('017 CA05: não devolver = %s deixa o saldo em %i', async (reter, saldo) => {
    const id = await emExecucao();
    const lancada = await chamar('mecanico', 'POST', `/os/${id}/pecas-usadas`, {
      pecaId,
      quantidade: 2,
    });
    const pecaUsadaId = (lancada.corpo as unknown as Com).pecasUsadas[0]!.id;
    await cancelar(id, {
      motivo: 'Desistiu',
      naoDevolver: reter ? [{ pecaUsadaId, motivo: 'Já instalada' }] : [],
    });
    expect(ordens.saldos.get(pecaId)).toBe(saldo);
  });
});

describe('consulta de OS (016)', () => {
  it('CA01 e CA02: filtra por número, e o estado não alarga a fila do mecânico', async () => {
    const { corpo } = await abrir();
    const lista = async (quem: string, query: string) =>
      (await chamar(quem, 'GET', `/os?${query}`)).corpo as unknown as { total: number };
    expect((await lista('atendente', 'numero=999999')).total).toBe(0);
    expect((await lista('atendente', 'estado=ABERTA')).total).toBeGreaterThan(0);
    expect((await lista('mecanico', 'estado=ENTREGUE')).total).toBe(0);
    expect((await chamar('atendente', 'GET', '/os?de=ontem')).status).toBe(422);

    const historico = await chamar('gerente', 'GET', `/os/${corpo.id}/historico`);
    expect(historico.status).toBe(200);
    expect((await chamar('almoxarife', 'GET', `/os/${corpo.id}/historico`)).status).toBe(403);
  });
});

it('016 CA02: o mecânico não filtra por cliente nem por período', async () => {
  await abrir();
  const listar = vi.spyOn(ordens, 'listar');
  await chamar('mecanico', 'GET', '/os?cliente=ana&de=2026-12-01&ate=2026-12-09&placa=ABC');
  expect(listar.mock.lastCall![0]).toMatchObject({ placa: 'ABC' });
  expect(listar.mock.lastCall![0].cliente).toBeUndefined();
  expect(listar.mock.lastCall![0].de).toBeUndefined();
  listar.mockRestore();
});
