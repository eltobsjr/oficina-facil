---
tipo: estado
atualizado: 2026-12-08
ultimo-devtrack: "2026-12-08 - F5 abrir OS"
---

# Estado — OficinaFácil

## Agora
F1 a F4 concluídas. Na F5, [[007 - Abrir OS]], [[008 - Registrar diagnóstico]] e [[009 - Montar orçamento]] estão prontas, commitadas e provadas no app web.

## Próximo passo
[[010 - Autorizar desconto]], que fecha a F5 (precisa de migration do aviso `DESCONTO_DECIDIDO` e usa Realtime).

## Bloqueios e dependências
- Usuário: rotacionar a senha do banco e a chave `service_role`.
- Usuário: login da CLI do Supabase para publicar a função de ping.
- Pendências e decisões em aberto: [[atual|Prioridades atuais]].

## Fatos voláteis
- Os commits da F5 e a rotina de ping não estão no GitHub (em 2026-12-08) — fonte: `git status`
- A API publicada no Render ainda não tem a F5; o banco já tem a migration nova (em 2026-12-08) — fonte: depende do push
