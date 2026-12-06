---
tipo: decisao
data: 2026-12-01
status: aceita
---

# 016 — Edge Function para manter a API acordada

## Contexto

A API roda no plano gratuito do Render ([[014 - Hospedagem da API no Render]]), que dorme depois de 15 minutos sem requisição. A primeira chamada depois disso leva cerca de um minuto, e o APK da semana 5 foi distribuído ao grupo apontando para ela.

## Exceção à stack

O `CLAUDE.md` (seção 2) lista **Edge Functions como fora da stack**. O usuário escolheu esta solução no chat em 2026-12-01, com a exceção explícita e **só para este pedido**. O `CLAUDE.md` não foi alterado: se o usuário quiser que a stack passe a admitir Edge Functions, a reescrita é dele.

## Relação com a decisão 006

A [[006 - Backend em Node e TypeScript]] (aceita) escolheu um backend próprio, sem Edge Function, e **continua valendo**: a regra de negócio, a validação e o acesso a dados ficam na API Node. Esta decisão abre só uma exceção de infraestrutura, uma função de ping sem regra de negócio, sem dado de usuário e sem acesso ao banco. Qualquer outra Edge Function exigiria nova decisão.

## Alternativas consideradas

- Workflow agendado do GitHub Actions: mais simples, sem exceção nem migration (era a recomendação).
- Edge Function com `pg_cron` (escolhida pelo usuário).

## Decisão

Uma Edge Function e um agendamento, **e mais nada**:

- Função `manter-api-acordada` (Deno), em `backend/supabase/functions/`. Faz `GET` em `https://oficina-facil.onrender.com/health` (ou na URL do segredo `API_HEALTH_URL`, se definido), espera até 90 s e nunca lança erro. A lógica fica em `handler.ts`, testada com o Vitest (`backend/test/manutencao/`).
- `verify_jwt = false` (em `backend/supabase/config.toml`): a função só chama uma URL fixa e não recebe nem devolve dado de usuário. Assim nenhuma chave do Supabase vai dentro do agendamento (R20). Qualquer um que saiba o endereço pode acionar o ping, o que só gera um `GET` no `/health`.
- Migration `20261201120000_manter_api_acordada` (R19: nada de SQL solto): extensões `pg_cron` e `pg_net`, schema `manutencao` (que a API REST não expõe) e a função `manutencao.pingar_api_render()`, sem permissão para `anon` e `authenticated`. O job `manter-api-acordada` roda a cada 10 minutos.
- A URL da função **não fica no repositório** (público, R30): vem do segredo `url_funcao_manter_api_acordada` do Vault, criado por `npm run db:configurar-ping` a partir do `SUPABASE_URL` do `.env`. Sem o segredo, a rotina não faz nada.

## Como publicar (uma vez)

Na pasta `backend/`, com a CLI do Supabase:

1. `npx supabase login` (interativo, só o dono faz).
2. `npx supabase functions deploy manter-api-acordada --project-ref <ref do projeto> --no-verify-jwt`.
3. `npm run db:configurar-ping` (cria o segredo e liga a rotina).

Para desligar: `SELECT cron.unschedule('manter-api-acordada');` numa migration nova.

## Consequências

- O Render grátis fica acordado (um serviço ligado o mês todo cabe nas 750 horas do plano), e o `/health` também toca o banco.
- Ping a cada 10 minutos gera uma linha por vez em `net._http_response` (limpa sozinha pelo `pg_net`).
- Isto é uma muleta do plano gratuito: ao migrar para um plano pago ou para a produção ([[014 - Hospedagem da API no Render]]), remover a função e o job.
- Mantém o projeto Supabase de desenvolvimento ativo, mas isso é efeito colateral, não garantia.
