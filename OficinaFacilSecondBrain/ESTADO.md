---
tipo: estado
atualizado: 2026-12-14
ultimo-devtrack: "2026-12-14 - F9 acabamento, menos o aparelho e a publicação"
---

# Estado — OficinaFácil

## Agora
F1 a F8 concluídas. F9 (020) em andamento: versão 1.0.1 publicada (web, imagem e API); faltam o teste no aparelho (CA01) e o CORS do web no Render (CA04).

## Próximo passo
Fechar a [[020 - Acabamento e entrega final]].

## Bloqueios e dependências
- Usuário: conectar o celular; `CORS_ORIGINS` no Render; rotacionar a senha do banco e a chave `service_role`.
- Usuário: login da CLI do Supabase para publicar a função de ping (não conferido se já foi feito).
- Pendências e decisões em aberto: [[atual|Prioridades atuais]].

## Fatos voláteis
- O Render não libera o CORS para o web publicado (em 2026-12-14) — fonte: requisição `OPTIONS` à API
