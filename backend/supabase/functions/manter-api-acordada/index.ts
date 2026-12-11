// Edge Function (Deno) chamada a cada 10 minutos pelo pg_cron: faz um GET no /health da API do
// Render para o plano gratuito não dormir. Decisão 016; lógica e testes em handler.ts.
import { pingarApi } from './handler.ts';

const URL_PADRAO = 'https://oficina-facil.onrender.com/health';

Deno.serve(async () => {
  const url = Deno.env.get('API_HEALTH_URL') ?? URL_PADRAO;
  const resultado = await pingarApi(url);
  console.log(JSON.stringify({ evento: 'ping_api', ...resultado }));
  return new Response(JSON.stringify(resultado), {
    status: resultado.ok ? 200 : 502,
    headers: { 'Content-Type': 'application/json' },
  });
});
