import { beforeEach, describe, expect, it } from 'vitest';
import { criarServicoServicos } from '../../src/modules/servicos/service.js';
import { ServicosEmMemoria, servico } from '../helpers/cadastros-fakes.js';

let repo: ServicosEmMemoria;
let svc: ReturnType<typeof criarServicoServicos>;
const existente = servico({ codigo: 'SRV-001', descricao: 'Troca de óleo' });

beforeEach(() => {
  repo = new ServicosEmMemoria([existente]);
  svc = criarServicoServicos({ repo });
});

const novo = {
  codigo: 'SRV-002',
  descricao: 'Alinhamento',
  valorCentavos: 12000,
  tempoEstimadoMin: 45,
};

describe('criar', () => {
  it('cria o serviço ativo, com valor em centavos', async () => {
    const criado = await svc.criar(novo);
    expect(criado).toMatchObject({ ...novo, ativo: true });
  });

  it('código repetido devolve 409 com o cadastro existente', async () => {
    await expect(svc.criar({ ...novo, codigo: 'SRV-001' })).rejects.toMatchObject({
      status: 409,
      codigo: 'codigo_duplicado',
      detalhes: { existente: { id: existente.id } },
    });
  });

  it('corrida no mesmo código também devolve 409', async () => {
    repo.concorrenciaNoCodigo = servico({ codigo: 'SRV-002' });
    await expect(svc.criar(novo)).rejects.toMatchObject({
      status: 409,
      codigo: 'codigo_duplicado',
    });
  });
});

describe('alterar', () => {
  it('altera o preço sem mexer no resto', async () => {
    const alterado = await svc.alterar(existente.id, { valorCentavos: 9500 });
    expect(alterado).toMatchObject({ valorCentavos: 9500, descricao: 'Troca de óleo' });
  });

  it('manter o próprio código não é duplicidade', async () => {
    await expect(svc.alterar(existente.id, { codigo: 'SRV-001' })).resolves.toBeDefined();
  });

  it('código de outro serviço devolve 409', async () => {
    await svc.criar(novo);
    await expect(svc.alterar(existente.id, { codigo: 'SRV-002' })).rejects.toMatchObject({
      status: 409,
    });
  });

  it('serviço inexistente devolve 404', async () => {
    await expect(svc.alterar(crypto.randomUUID(), { descricao: 'Outro' })).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe('inativar', () => {
  it('inativa e é idempotente', async () => {
    expect((await svc.inativar(existente.id)).ativo).toBe(false);
    expect((await svc.inativar(existente.id)).ativo).toBe(false);
  });
});

describe('listar', () => {
  it('filtra por ativo e por texto', async () => {
    await svc.criar(novo);
    await svc.inativar(existente.id);
    const ativos = await svc.listar({ pagina: 1, limite: 20, ativo: true });
    expect(ativos.itens.map((s) => s.codigo)).toEqual(['SRV-002']);
    const busca = await svc.listar({ pagina: 1, limite: 20, q: 'óleo' });
    expect(busca.total).toBe(1);
  });
});
