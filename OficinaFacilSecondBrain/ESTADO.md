---
tipo: estado
atualizado: 2026-12-08
ultimo-devtrack: "2026-12-08 - F5 abrir OS"
---

# Estado — OficinaFácil

## Agora
F1 a F4 concluídas. Na F5, a [[007 - Abrir OS]] está pronta e commitada, provada por testes e builds, ainda não no app real.

## Próximo passo
Provar a 007 no app real com sessão e começar a [[008 - Registrar diagnóstico]].

## Bloqueios e dependências
- Usuário: rotacionar a senha do banco e a chave `service_role`.
- Usuário: login da CLI do Supabase para publicar a função de ping.
- Pendências e decisões em aberto: [[atual|Prioridades atuais]].

## Fatos voláteis
- Commit da 007 e a rotina de ping não estão no GitHub (em 2026-12-08) — fonte: `git status`
- A API publicada no Render ainda não tem a 007 (em 2026-12-08) — fonte: depende do push
