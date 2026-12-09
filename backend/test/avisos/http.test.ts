import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { definirDependenciasDeAvisos } from '../../src/modules/avisos/index.js';
import { iniciarApi, type ApiDeTeste } from '../helpers/api.js';
import { RepositorioEmMemoria, perfil } from '../helpers/usuarios-fakes.js';

const aviso = '3c9b1f20-6d4e-4b7a-8f51-2a0d9c7e6b14';
const lidos: string[] = [];
let api: ApiDeTeste;

beforeAll(async () => {
  api = await iniciarApi(
    new RepositorioEmMemoria([
      perfil({ usuarioId: 'atendente', perfil: 'ATENDENTE' }),
      perfil({ usuarioId: 'gerente', perfil: 'GERENTE' }),
      perfil({ usuarioId: 'mecanico', perfil: 'MECANICO' }),
    ]),
  );
  definirDependenciasDeAvisos({
    repo: {
      listar: async (destinatarioId) => {
        const meus = destinatarioId === 'atendente';
        return {
          itens: meus
            ? [
                {
                  id: aviso,
                  tipo: 'DESCONTO_DECIDIDO' as const,
                  osId: null,
                  osNumero: 7,
                  lidoEm: null,
                  criadoEm: new Date('2026-12-08T12:00:00Z'),
                },
              ]
            : [],
          total: meus ? 1 : 0,
        };
      },
      marcarLido: async (id, destinatarioId) => {
        if (destinatarioId !== 'atendente') return false;
        lidos.push(id);
        return true;
      },
    },
  });
});
afterAll(async () => {
  definirDependenciasDeAvisos(undefined);
  await api.encerrar();
});

const chamar = async (quem: string, metodo: string, caminho: string) =>
  api.requisitar(metodo, caminho, { token: await api.token(quem) });

describe('avisos (CA09)', () => {
  it('lista e marca só os próprios', async () => {
    const lista = (await (await chamar('atendente', 'GET', '/avisos')).json()) as object;
    expect(lista).toMatchObject({ total: 1, itens: [{ lido: false, osNumero: 7 }] });
    expect((await chamar('atendente', 'POST', `/avisos/${aviso}/lido`)).status).toBe(200);
    expect(lidos).toEqual([aviso]);
    expect((await chamar('gerente', 'POST', `/avisos/${aviso}/lido`)).status).toBe(404);
  });

  it('o mecânico não tem avisos: 403', async () => {
    expect((await chamar('mecanico', 'GET', '/avisos')).status).toBe(403);
  });
});
