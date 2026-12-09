---
tipo: feature
data: 2026-10-30
status: concluida
fase: F6
uc: "UC11"
us: "US11, US12"
rf: "RF11"
---

# 011 — Registrar aprovação do cliente

## Objetivo

Entregar **UC11 — Registrar aprovação do cliente** para o ator **Atendente**. Fluxo completo (principal, alternativos e exceções) em [[Casos de uso]], seção UC11.

## Diagrama

Esboço do comportamento (diagrama de sequência), antes de codar. Tudo vem de [[Casos de uso]], [[Modelo de dados]] e [[Endpoints]]; o que é ⚠️ continua a confirmar.

```mermaid
sequenceDiagram
  actor U as Atendente
  participant A as App Flutter
  participant API as API Express
  participant DB as Postgres (RLS)
  U->>A: aprova ou recusa (forma de contato, motivo)
  A->>API: POST /os/:id/aprovacao
  API->>DB: OS está em AGUARDANDO_APROVACAO?
  alt outro estado
    API-->>A: 409
  else aprovou (transação)
    API->>DB: INSERT aprovacoes
    API->>DB: UPDATE ordens_servico: APROVADA
    API->>DB: INSERT historico_transicoes
  else recusou (transação)
    API->>DB: INSERT aprovacoes com o motivo
    API->>DB: UPDATE ordens_servico: CANCELADA
    API->>DB: INSERT historico_transicoes
  end
  API-->>A: 200
```

### Impacto no sistema

- **Escreve:** `aprovacoes`, `ordens_servico`, `historico_transicoes`. **Estado:** `AGUARDANDO_APROVACAO` → `APROVADA` ou `CANCELADA` (RN03, RN04).
- **Impacto real:** é o portão da execução: sem aprovação a OS não vai a `EM_EXECUCAO`. Recusar cancela sem passar pela 017.
- **Fora do MVP:** pedir ajuste e voltar ao orçamento (decisão 003 aberta).
- **Quem depende desta:** [[012 - Executar serviço]].

## Referências

| Item | Valor |
|---|---|
| Fase | F6 — Aprovação e execução |
| Caso de uso | UC11 |
| Histórias | US11, US12 |
| Requisitos | RF11 |
| Ator | Atendente |
| Regras de negócio | RN03, RN04 |
| Tabelas | aprovacoes, ordens_servico, historico_transicoes |
| Especificação | [[Casos de uso]], [[Histórias de usuário]], [[Requisitos]], [[Modelo de dados]] |

## Critérios de aceitação

| # | Critério | Status |
|---|---|---|
| CA01 | Aprovação leva a OS de `AGUARDANDO_APROVACAO` para `APROVADA`, com data/hora e forma de contato | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA02 | Recusa leva a OS para `CANCELADA` e registra o motivo (US12) ⚠️ | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA03 | Cliente pedir ajuste e voltar ao orçamento (FORA DO MVP até a decisão D3) | ❌ Descartado (fora do MVP) |
| CA04 | Orçamento fica imutável em `AGUARDANDO_APROVACAO`: tentativa de alterar recebe 409 | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA05 | Antes da resposta, o atendente reabre o orçamento e a OS volta a `DIAGNOSTICADA`, com histórico | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA06 | A resposta do cliente leva o total mostrado ao atendente; se o orçamento mudou, recebe 409 e nada é registrado | ✅ Concluído (testes automatizados, 2026-12-08) |

Legenda: 🔲 Pendente · 🔄 Em progresso · ✅ Concluído · ❌ Descartado. ⚠️ = fluxo deduzido, conferir com o documento oficial.

## API

| Método | Caminho (`/api/v1`) | Perfis | O que faz |
|---|---|---|---|
| POST | `/os/:id/aprovacao` | Atendente | Aprova (`APROVADA`) ou recusa (`CANCELADA`) |
| POST | `/os/:id/orcamento/revisao` | Atendente | Reabre o orçamento (`DIAGNOSTICADA`) |

Contrato completo em [[Endpoints]].

## Telas

- **T19 Aprovação ou recusa do cliente** — `/os/:id/aprovacao` (Atendente)

Catálogo completo em [[Mapa de telas]].

## Dependências

- [[009 - Montar orçamento]]

## Tarefas

As tarefas desta feature ficam no [[CHECKLIST]], na seção da fase.

## Notas técnicas

[[003 - Ajuste do orçamento e serviço extra]]: o cliente aprova, recusa ou pede revisão. Recusa exige motivo.
