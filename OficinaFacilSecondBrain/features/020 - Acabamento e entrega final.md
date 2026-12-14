---
tipo: feature
data: 2026-10-30
status: em andamento
fase: F9
uc: "—"
us: "—"
rf: "—"
---

# 020 — Acabamento e entrega final

## Objetivo

Android, integração, documentos e release.

## Diagrama

Esboço da estrutura e do fluxo desta feature, antes de codar.

```mermaid
flowchart LR
  A[Testar no Android e na web] --> B[smoke.sh: ABERTA até ENTREGUE]
  B --> C[Publicar imagem Docker, API de demonstração, web e APK]
  C --> D[Atualizar diagramas, UCs, histórias e PDFs]
  D --> E[Changelog, versão e tag]
```

### Impacto no sistema

- **Escreve:** nada de negócio.
- **Impacto real:** prova o sistema inteiro de ponta a ponta e fecha as entregas (R6); só começa com tudo antes disso ✅.

## Referências

| Item | Valor |
|---|---|
| Fase | F9 — Acabamento e entrega final |
| Caso de uso | — |
| Histórias | — |
| Requisitos | — |
| Ator | Time de desenvolvimento |
| Regras de negócio | — |
| Tabelas | — |
| Especificação | [[Casos de uso]], [[Histórias de usuário]], [[Requisitos]], [[Modelo de dados]] |

## Critérios de aceitação

| # | Critério | Status |
|---|---|---|
| CA01 | App testado em dispositivo Android e layout ajustado para telas pequenas | 🔄 Em progresso: layout ajustado e coberto por teste automático em 320 px; falta rodar no aparelho |
| CA02 | Layout web responsivo conferido | ✅ Concluído: todas as rotas em 1366x768 e em celular, por teste automático e imagens das telas principais (2026-12-14) |
| CA03 | Teste de integração (smoke.sh) cobre o fluxo completo `ABERTA` até `ENTREGUE` contra o Supabase de dev | ✅ Concluído: 20/20 em 2026-12-14, com o banco igual antes e depois |
| CA04 | Imagem Docker do backend publicada e API de demonstração no ar; web publicado e APK gerado | 🔄 Em progresso: imagem, web e API publicados em 2026-12-14 e APK de release assinado; falta `CORS_ORIGINS` no Render para o web falar com a API ([[017 - Publicação do web e da imagem pelo GitHub]]) |
| CA05 | Diagramas, casos de uso, histórias e PDFs atualizados com o que mudou | ✅ Concluído: nada mudou em casos de uso e histórias; arquitetura e PDFs atualizados |
| CA06 | Changelog, versão e tag criados | ✅ Concluído: [[CHANGELOG]], versão 1.0.0 e tag `v1.0.0` |

Legenda: 🔲 Pendente · 🔄 Em progresso · ✅ Concluído · ❌ Descartado. ⚠️ = fluxo deduzido, conferir com o documento oficial.

## API

Sem endpoint próprio.

## Telas

Sem tela própria.

## Dependências

- [[019 - Ver faturamento]]

## Tarefas

As tarefas desta feature ficam no [[CHECKLIST]], na seção da fase.
