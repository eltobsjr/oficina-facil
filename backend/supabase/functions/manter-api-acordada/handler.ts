/**
 * Lógica da Edge Function que mantém a API do Render acordada (decisão 016).
 *
 * Fica separada do `index.ts` (que só existe no Deno) para ser testada com o Vitest. Nunca lança
 * erro: o resultado, bom ou ruim, sempre volta num objeto. O relógio é injetável (R15).
 */

export interface ResultadoPing {
  ok: boolean;
  status: number | null;
  duracaoMs: number;
  erro?: string;
}

export interface OpcoesPing {
  fetcher?: typeof fetch;
  /** Tempo máximo de espera. O Render grátis leva cerca de um minuto para acordar. */
  limiteMs?: number;
  agora?: () => number;
}

export async function pingarApi(url: string, opcoes: OpcoesPing = {}): Promise<ResultadoPing> {
  const { fetcher = fetch, limiteMs = 90_000, agora = () => performance.now() } = opcoes;
  const inicio = agora();
  try {
    const resposta = await fetcher(url, { method: 'GET', signal: AbortSignal.timeout(limiteMs) });
    return {
      ok: resposta.ok,
      status: resposta.status,
      duracaoMs: Math.round(agora() - inicio),
    };
  } catch (erro) {
    const nome = erro instanceof Error ? erro.name : 'Erro';
    return {
      ok: false,
      status: null,
      duracaoMs: Math.round(agora() - inicio),
      erro: nome === 'TimeoutError' ? 'tempo esgotado' : 'sem resposta',
    };
  }
}
