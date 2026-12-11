-- Mantém a API do Render acordada (decisão 016): a cada 10 minutos o pg_cron chama, pelo pg_net,
-- a Edge Function `manter-api-acordada`. É a única rotina agendada do banco.
--
-- A URL da função não fica neste arquivo: vem do Vault, no segredo
-- `url_funcao_manter_api_acordada`, criado por `npm run db:configurar-ping` (R20 e R30).
-- Sem o segredo, a rotina não faz nada.

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schema próprio: a API REST do Supabase só expõe `public`, então nada daqui vira endpoint.
CREATE SCHEMA IF NOT EXISTS manutencao;

CREATE OR REPLACE FUNCTION manutencao.pingar_api_render() RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  url_funcao text;
BEGIN
  SELECT decrypted_secret INTO url_funcao
  FROM vault.decrypted_secrets
  WHERE name = 'url_funcao_manter_api_acordada';

  IF url_funcao IS NULL THEN
    RAISE NOTICE 'Segredo url_funcao_manter_api_acordada ausente: nada a fazer.';
    RETURN;
  END IF;

  PERFORM net.http_post(
    url := url_funcao,
    body := '{}'::jsonb,
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 100000
  );
END;
$$;

REVOKE ALL ON FUNCTION manutencao.pingar_api_render() FROM PUBLIC;

-- Idempotente: agendar de novo com o mesmo nome só atualiza o job.
SELECT cron.schedule(
  'manter-api-acordada',
  '*/10 * * * *',
  $cron$SELECT manutencao.pingar_api_render()$cron$
);
