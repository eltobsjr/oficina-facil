---
tipo: estado
atualizado: 2026-12-08
ultimo-devtrack: "2026-12-08 - F5 e F6 até a S10"
---

# Estado — OficinaFácil

## Agora
F1 a F5 concluídas; da F6, [[011 - Registrar aprovação do cliente]] e [[012 - Executar serviço]] prontas. Commits locais.

## Próximo passo
S11: [[013 - Registrar peças utilizadas]], com baixa no estoque.

## Bloqueios e dependências
- Usuário: rotacionar a senha do banco e a chave `service_role`.
- Usuário: login da CLI do Supabase para publicar a função de ping.
- Pendências e decisões em aberto: [[atual|Prioridades atuais]].

## Fatos voláteis
- Os commits da F5 e a rotina de ping não estão no GitHub (em 2026-12-08) — fonte: `git status`
- A API publicada no Render ainda não tem a F5; o banco já tem a migration nova (em 2026-12-08) — fonte: depende do push
