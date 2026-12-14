---
tipo: decisao
data: 2026-12-14
status: aceita
---

# 017 — Publicação do web e da imagem pelo GitHub

## Contexto

A feature [[020 - Acabamento e entrega final]] pede o app web publicado e a imagem Docker do backend publicada. O vault não dizia onde.

## Alternativas consideradas

- Site estático no Render: exige configurar o painel à mão.
- GitHub Pages para o web e GitHub Container Registry para a imagem (escolhida): o repositório já é público, não tem custo e sai do próprio CI.

## Decisão

O workflow `.github/workflows/publicar.yml` roda em cada tag `v*` (ou à mão) e publica a imagem em `ghcr.io/eltobsjr/oficina-facil-backend` e o web em `https://eltobsjr.github.io/oficina-facil/`. A API continua no Render ([[014 - Hospedagem da API no Render]]).

## Consequências

- O ambiente `github-pages` só aceita publicar do ramo `main` e de tags `v*`.
- O repositório precisa das variáveis `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` e `API_URL` (só valores públicos) e do Pages ligado com origem "GitHub Actions".
- O Render precisa de `CORS_ORIGINS=https://eltobsjr.github.io` para o web falar com a API.
- O web publicado usa o mesmo projeto Supabase da demonstração.
