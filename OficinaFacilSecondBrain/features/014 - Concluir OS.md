---
tipo: feature
data: 2026-10-30
status: concluida
fase: F7
uc: "UC14"
us: "US15"
rf: "RF14, RF20"
---

# 014 — Concluir OS

## Objetivo

Entregar **UC14 — Concluir OS** para o ator **Mecânico**. Fluxo completo (principal, alternativos e exceções) em [[Casos de uso]], seção UC14.

## Diagrama

Esboço do comportamento (diagrama de sequência), antes de codar. Tudo vem de [[Casos de uso]], [[Modelo de dados]] e [[Endpoints]]; o que é ⚠️ continua a confirmar.

```mermaid
sequenceDiagram
  actor U as Mecânico
  participant A as App Flutter
  participant API as API Express
  participant DB as Postgres (RLS)
  U->>A: Concluir OS
  A->>API: POST /os/:id/concluir
  API->>DB: OS está em EM_EXECUCAO?
  alt outro estado
    API-->>A: 409
  else (transação)
    API->>DB: UPDATE ordens_servico: CONCLUIDA e data/hora
    API->>DB: INSERT historico_transicoes
    API->>DB: INSERT avisos para o atendente
    API-->>A: 200
  end
  DB-->>A: Realtime: veículo pronto
```

### Impacto no sistema

- **Escreve:** `ordens_servico`, `historico_transicoes`, `avisos`. **Estado:** `EM_EXECUCAO` → `CONCLUIDA`.
- **Impacto real:** é o que habilita a entrega e o pagamento (015) e avisa o atendente de que o cliente pode ser chamado.
- **Quem depende desta:** [[015 - Entregar e registrar pagamento]].

## Referências

| Item | Valor |
|---|---|
| Fase | F7 — Concluir, entregar e cancelar |
| Caso de uso | UC14 |
| Histórias | US15 |
| Requisitos | RF14, RF20 |
| Ator | Mecânico |
| Regras de negócio | RN01 |
| Tabelas | ordens_servico, historico_transicoes, avisos |
| Especificação | [[Casos de uso]], [[Histórias de usuário]], [[Requisitos]], [[Modelo de dados]] |

## Critérios de aceitação

| # | Critério | Status |
|---|---|---|
| CA01 | Concluir leva a OS de `EM_EXECUCAO` para `CONCLUIDA` com data/hora | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA02 | O atendente recebe aviso no app de que o veículo está pronto (D10) | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA03 | OS fora de `EM_EXECUCAO` não pode ser concluída | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA04 | Com complemento aguardando resposta, a OS não conclui (409) | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA05 | Havendo peças aprovadas sem lançamento, o app mostra quais e pede confirmação, mas permite concluir | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA06 | Qualquer mecânico conclui | ✅ Concluído (testes automatizados, 2026-12-08) |

Legenda: 🔲 Pendente · 🔄 Em progresso · ✅ Concluído · ❌ Descartado. ⚠️ = fluxo deduzido, conferir com o documento oficial.

## API

| Método | Caminho (`/api/v1`) | Perfis | O que faz |
|---|---|---|---|
| POST | `/os/:id/concluir` | Mecânico | Leva a `CONCLUIDA` e cria aviso para o atendente |

Contrato completo em [[Endpoints]].

## Telas

- **T15 Detalhe da OS (dados, orçamento, peças, histórico, ações por estado)** — `/os/:id` (Atendente, Gerente, Mecânico (sem documento e telefone do cliente))
- **T24 Notificações no app (desconto pendente ou decidido, saldo insuficiente, OS concluída)** — `/notificacoes` (Atendente, Almoxarife, Gerente)

Catálogo completo em [[Mapa de telas]].

## Dependências

- [[012 - Executar serviço]]

## Tarefas

As tarefas desta feature ficam no [[CHECKLIST]], na seção da fase.
