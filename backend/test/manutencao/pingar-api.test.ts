import { describe, expect, it } from 'vitest';
import { pingarApi } from '../../supabase/functions/manter-api-acordada/handler.js';

const URL_FALSA = 'https://api-ficticia.example.com/health';

function relogio(...instantes: number[]) {
  let i = 0;
  return () => instantes[Math.min(i++, instantes.length - 1)]!;
}

describe('pingarApi', () => {
  it('resposta 200: ok, com o status e a duração medida pelo relógio injetado', async () => {
    const chamadas: string[] = [];
    const fetcher = (async (url: string) => {
      chamadas.push(url);
      return new Response('{}', { status: 200 });
    }) as unknown as typeof fetch;

    const r = await pingarApi(URL_FALSA, { fetcher, agora: relogio(1000, 1450) });

    expect(r).toEqual({ ok: true, status: 200, duracaoMs: 450 });
    expect(chamadas).toEqual([URL_FALSA]);
  });

  it('resposta de erro (503): não é ok e guarda o status', async () => {
    const fetcher = (async () => new Response('', { status: 503 })) as unknown as typeof fetch;
    const r = await pingarApi(URL_FALSA, { fetcher, agora: relogio(0, 10) });
    expect(r).toMatchObject({ ok: false, status: 503 });
  });

  it('falha de rede: nunca lança, devolve erro sem detalhe interno', async () => {
    const fetcher = (async () => {
      throw new TypeError('getaddrinfo ENOTFOUND api-ficticia.example.com');
    }) as unknown as typeof fetch;
    const r = await pingarApi(URL_FALSA, { fetcher, agora: relogio(0, 5) });
    expect(r).toEqual({ ok: false, status: null, duracaoMs: 5, erro: 'sem resposta' });
    expect(JSON.stringify(r)).not.toContain('ENOTFOUND');
  });

  it('API que não responde dentro do limite: tempo esgotado', async () => {
    const fetcher = ((_url: string, init?: RequestInit) =>
      new Promise((_ok, falha) => {
        init?.signal?.addEventListener('abort', () => falha(init.signal?.reason));
      })) as unknown as typeof fetch;

    const r = await pingarApi(URL_FALSA, { fetcher, limiteMs: 20 });

    expect(r).toMatchObject({ ok: false, status: null, erro: 'tempo esgotado' });
  });
});
