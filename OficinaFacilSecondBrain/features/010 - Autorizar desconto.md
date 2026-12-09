---
tipo: feature
data: 2026-10-30
status: concluida
fase: F5
uc: "UC10"
us: "US10"
rf: "RF10"
---

# 010 — Autorizar desconto

## Objetivo

Entregar **UC10 — Autorizar desconto** para o ator **Atendente (solicita), Gerente (decide)**. Fluxo completo (principal, alternativos e exceções) em [[Casos de uso]], seção UC10.

## Diagrama

Esboço do comportamento (diagrama de sequência), antes de codar. Tudo vem de [[Casos de uso]], [[Modelo de dados]] e [[Endpoints]]; o que é ⚠️ continua a confirmar.

```mermaid
sequenceDiagram
  actor U as Atendente e Gerente
  participant A as App Flutter
  participant API as API Express
  participant DB as Postgres (RLS)
  U->>A: pede autorização (desconto acima de 10%)
  A->>API: POST /os/:id/orcamento/solicitacao-desconto
  API->>DB: INSERT autorizacoes_desconto (PENDENTE)
  API->>DB: INSERT avisos DESCONTO_PENDENTE para o gerente
  DB-->>A: Realtime entrega o aviso ao app do gerente
  Note over U,A: o gerente abre a lista de pendentes
  A->>API: POST /solicitacoes-desconto/:id/decisao (JWT do gerente)
  API->>API: perfil é GERENTE? (senão 403)
  API->>DB: UPDATE decisão: gerente, valor autorizado (≤ pedido), data
  API->>DB: INSERT avisos DESCONTO_DECIDIDO para o atendente
  DB-->>A: Realtime entrega o aviso ao atendente
  Note over API,DB: se subtotal ou desconto mudar depois,<br/>a autorização perde a validade
```

### Impacto no sistema

- **Escreve:** `autorizacoes_desconto` e `avisos`.
- **Impacto real:** é a primeira feature que usa Realtime e a única leitura direta do app no banco (só os `avisos` do próprio usuário, por RLS). Também cria a infraestrutura de avisos que 013 e 014 reutilizam.
- **Destrava:** a confirmação do orçamento acima de 10% (009, CA06 e CA07).

## Referências

| Item | Valor |
|---|---|
| Fase | F5 — Abrir, diagnosticar e orçar |
| Caso de uso | UC10 |
| Histórias | US10 |
| Requisitos | RF10 |
| Ator | Atendente (solicita), Gerente (decide) |
| Regras de negócio | RN02 |
| Tabelas | autorizacoes_desconto, avisos |
| Especificação | [[Casos de uso]], [[Histórias de usuário]], [[Requisitos]], [[Modelo de dados]] |

## Critérios de aceitação

| # | Critério | Status |
|---|---|---|
| CA01 | O atendente solicita a autorização de um desconto acima de 10%; a solicitação nasce `PENDENTE` e o gerente recebe aviso | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA02 | O gerente aprova ou recusa pela própria sessão; a decisão registra gerente, valor autorizado e data | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA03 | O gerente pode autorizar um valor menor que o pedido (valor autorizado ≤ solicitado) ⚠️ | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA04 | Perfil diferente de Gerente não decide (403) | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA05 | A autorização perde a validade se o subtotal ou o desconto do orçamento mudar depois; voltando aos mesmos valores, ela volta a valer (confirmado em 2026-12-08) | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA06 | Recusa devolve o controle ao atendente, que ajusta o desconto ou segue sem ele | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA07 | Aprovada e válida, a autorização permite confirmar o orçamento (feature 009) | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA08 | A decisão gera o aviso `DESCONTO_DECIDIDO` para o atendente e o pedido gera `DESCONTO_PENDENTE` para o gerente | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA09 | O usuário lista os próprios avisos, marca como lido e vê o aviso novo chegar sem recarregar (Realtime); só enxerga os dele | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA10 | A lista de descontos identifica quando o pedido é de um complemento | ✅ Concluído (testes automatizados, 2026-12-08) |

Legenda: 🔲 Pendente · 🔄 Em progresso · ✅ Concluído · ❌ Descartado. ⚠️ = fluxo deduzido, conferir com o documento oficial.

## API

| Método | Caminho (`/api/v1`) | Perfis | O que faz |
|---|---|---|---|
| POST | `/os/:id/orcamento/solicitacao-desconto` | Atendente | Pede autorização de desconto acima de 10% (nasce `PENDENTE`, avisa o gerente) |
| GET | `/solicitacoes-desconto` | Gerente | Lista pendentes e decididas |
| POST | `/solicitacoes-desconto/:id/decisao` | Gerente | Aprova (valor igual ou menor) ou recusa, com o próprio JWT; avisa o atendente |
| GET | `/avisos` | Atendente, Almoxarife, Gerente | Avisos do próprio usuário (T24); a primeira feature a produzir avisos é esta |
| POST | `/avisos/:id/lido` | Atendente, Almoxarife, Gerente | Marca aviso como lido |

Contrato completo em [[Endpoints]].

## Telas

- **T17 Orçamento (inclui pedir autorização de desconto)** — `/os/:id/orcamento` (Atendente)
- **T18 Solicitações de desconto (pendentes e decididas)** — `/descontos` (Gerente)
- **T24 Notificações no app (desconto pendente ou decidido, saldo insuficiente, OS concluída)** — `/notificacoes` (Atendente, Almoxarife, Gerente)

Catálogo completo em [[Mapa de telas]].

## Dependências

- [[009 - Montar orçamento]]

## Tarefas

As tarefas desta feature ficam no [[CHECKLIST]], na seção da fase.

## Notas técnicas

Extensão de UC09 (`«extend»`). Decisão 007 revisada: autorização assíncrona, sem senha de gerente passando pelo backend.
