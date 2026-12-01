import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { iniciarApi, type ApiDeTeste } from '../helpers/api.js';
import {
  ClientesEmMemoria,
  ServicosEmMemoria,
  VeiculosEmMemoria,
  servico,
} from '../helpers/cadastros-fakes.js';
import { RepositorioEmMemoria, perfil } from '../helpers/usuarios-fakes.js';

let api: ApiDeTeste;
let servicos: ServicosEmMemoria;
const ativo = servico({ codigo: 'SRV-001', descricao: 'Troca de óleo' });
const inativo = servico({ codigo: 'SRV-009', descricao: 'Serviço antigo', ativo: false });

beforeAll(async () => {
  servicos = new ServicosEmMemoria([ativo, inativo]);
  api = await iniciarApi(
    new RepositorioEmMemoria([
      perfil({ usuarioId: 'atendente', perfil: 'ATENDENTE' }),
      perfil({ usuarioId: 'mecanico', perfil: 'MECANICO' }),
      perfil({ usuarioId: 'almoxarife', perfil: 'ALMOXARIFE' }),
      perfil({ usuarioId: 'gerente', perfil: 'GERENTE' }),
    ]),
    { clientes: new ClientesEmMemoria(), veiculos: new VeiculosEmMemoria(), servicos },
  );
});
afterAll(() => api.encerrar());

const corpoValido = {
  codigo: 'SRV-002',
  descricao: 'Alinhamento',
  valorCentavos: 12000,
  tempoEstimadoMin: 45,
};

const escritas: [string, string, unknown?][] = [
  ['POST', '/servicos', corpoValido],
  ['PATCH', `/servicos/${ativo.id}`, { descricao: 'Outro' }],
  ['POST', `/servicos/${ativo.id}/inativar`],
];

describe('permissões', () => {
  it.each(['atendente', 'mecanico', 'almoxarife'])(
    '%s não escreve: 403 e nada muda',
    async (quem) => {
      const token = await api.token(quem);
      for (const [metodo, caminho, corpo] of escritas) {
        const r = await api.requisitar(metodo, caminho, { token, corpo });
        expect(r.status, `${metodo} ${caminho}`).toBe(403);
      }
      expect(servicos.dados.size).toBe(2);
      expect(servicos.dados.get(ativo.id)?.ativo).toBe(true);
    },
  );

  it.each(['mecanico', 'almoxarife'])('%s não lista serviços: 403', async (quem) => {
    const r = await api.requisitar('GET', '/servicos', { token: await api.token(quem) });
    expect(r.status).toBe(403);
  });

  it('sem token recebe 401', async () => {
    for (const [metodo, caminho, corpo] of [['GET', '/servicos'], ...escritas] as [
      string,
      string,
      unknown?,
    ][]) {
      expect((await api.requisitar(metodo, caminho, { corpo })).status).toBe(401);
    }
  });
});

describe('listagem', () => {
  it('o atendente vê só os ativos (CA04)', async () => {
    const r = await api.requisitar('GET', '/servicos', { token: await api.token('atendente') });
    const corpo = (await r.json()) as { itens: { codigo: string }[] };
    expect(r.status).toBe(200);
    expect(corpo.itens.map((s) => s.codigo)).toEqual(['SRV-001']);
  });

  it('o atendente não consegue pedir os inativos', async () => {
    const r = await api.requisitar('GET', '/servicos?ativo=false', {
      token: await api.token('atendente'),
    });
    const corpo = (await r.json()) as { total: number };
    expect(corpo.total).toBe(1);
  });

  it('o gerente vê todos e pode filtrar', async () => {
    const token = await api.token('gerente');
    const todos = (await (await api.requisitar('GET', '/servicos', { token })).json()) as {
      total: number;
    };
    expect(todos.total).toBe(2);
    const inativos = (await (
      await api.requisitar('GET', '/servicos?ativo=false', { token })
    ).json()) as { itens: { codigo: string }[] };
    expect(inativos.itens.map((s) => s.codigo)).toEqual(['SRV-009']);
  });
});

describe('gerente', () => {
  let token: string;
  beforeAll(async () => {
    token = await api.token('gerente');
  });

  it('cadastra serviço (201) em centavos (CA01)', async () => {
    const r = await api.requisitar('POST', '/servicos', { token, corpo: corpoValido });
    expect(r.status).toBe(201);
    expect(await r.json()).toMatchObject({ ...corpoValido, ativo: true });
  });

  it.each([0, -100])('valor %i é recusado com 422 (CA02)', async (valorCentavos) => {
    const r = await api.requisitar('POST', '/servicos', {
      token,
      corpo: { ...corpoValido, codigo: 'SRV-X', valorCentavos },
    });
    expect(r.status).toBe(422);
  });

  it('valor decimal é recusado: dinheiro é inteiro em centavos', async () => {
    const r = await api.requisitar('POST', '/servicos', {
      token,
      corpo: { ...corpoValido, codigo: 'SRV-X', valorCentavos: 10.5 },
    });
    expect(r.status).toBe(422);
  });

  it('tempo zero é recusado com 422', async () => {
    const r = await api.requisitar('POST', '/servicos', {
      token,
      corpo: { ...corpoValido, codigo: 'SRV-X', tempoEstimadoMin: 0 },
    });
    expect(r.status).toBe(422);
  });

  it('código duplicado: 409 com o existente', async () => {
    const r = await api.requisitar('POST', '/servicos', {
      token,
      corpo: { ...corpoValido, codigo: 'SRV-001' },
    });
    expect(r.status).toBe(409);
    const corpo = (await r.json()) as { erro: { detalhes: { existente: { id: string } } } };
    expect(corpo.erro.detalhes.existente.id).toBe(ativo.id);
  });

  it('altera o preço (200) e corpo vazio dá 422', async () => {
    const r = await api.requisitar('PATCH', `/servicos/${ativo.id}`, {
      token,
      corpo: { valorCentavos: 9000 },
    });
    expect(r.status).toBe(200);
    expect(((await r.json()) as { valorCentavos: number }).valorCentavos).toBe(9000);
    const vazio = await api.requisitar('PATCH', `/servicos/${ativo.id}`, { token, corpo: {} });
    expect(vazio.status).toBe(422);
  });

  it('inativa o serviço, que some da lista do atendente (CA04)', async () => {
    const r = await api.requisitar('POST', `/servicos/${ativo.id}/inativar`, { token });
    expect(r.status).toBe(200);
    const lista = await api.requisitar('GET', '/servicos', { token: await api.token('atendente') });
    const corpo = (await lista.json()) as { itens: { id: string }[] };
    expect(corpo.itens.map((s) => s.id)).not.toContain(ativo.id);
  });

  it('serviço inexistente: 404; id inválido: 422', async () => {
    expect(
      (
        await api.requisitar('PATCH', `/servicos/${crypto.randomUUID()}`, {
          token,
          corpo: { descricao: 'Zé' },
        })
      ).status,
    ).toBe(404);
    expect((await api.requisitar('POST', '/servicos/abc/inativar', { token })).status).toBe(422);
  });
});
