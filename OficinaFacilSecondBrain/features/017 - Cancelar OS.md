---
tipo: feature
data: 2026-10-30
status: concluida
fase: F7
uc: "UC17"
us: "US18"
rf: "RF17"
---

# 017 — Cancelar OS

## Objetivo

Entregar **UC17 — Cancelar OS** para o ator **Atendente, Gerente**. Fluxo completo (principal, alternativos e exceções) em [[Casos de uso]], seção UC17.

## Diagrama

Esboço do comportamento (diagrama de sequência), antes de codar. Tudo vem de [[Casos de uso]], [[Modelo de dados]] e [[Endpoints]]; o que é ⚠️ continua a confirmar.

```mermaid
sequenceDiagram
  actor U as Atendente ou Gerente
  participant A as App Flutter
  participant API as API Express
  participant DB as Postgres (RLS)
  U->>A: motivo e confirmação
  A->>API: POST /os/:id/cancelar
  API->>API: perfil é Atendente ou Gerente? (senão 403)
  API->>DB: OS está antes de ENTREGUE?
  alt ENTREGUE ou já CANCELADA
    API-->>A: 409
  else (uma única transação)
    API->>DB: UPDATE ordens_servico: CANCELADA, motivo e autor
    API->>DB: devolve as peças lançadas (exceto "não devolver")
    API->>DB: INSERT movimentacoes_estoque (estorno) e UPDATE pecas
    API->>DB: INSERT historico_transicoes
    API-->>A: 200
  end
```

### Impacto no sistema

- **Escreve:** `ordens_servico`, `historico_transicoes`, `pecas_usadas`, `movimentacoes_estoque` (e `pecas`).
- **Impacto real:** é a única feature que mexe no estoque de volta; se o estorno falhar, o cancelamento inteiro desfaz (R14).
- **Estado:** qualquer não terminal → `CANCELADA` (RN05, RN06).

## Referências

| Item | Valor |
|---|---|
| Fase | F7 — Concluir, entregar e cancelar |
| Caso de uso | UC17 |
| Histórias | US18 |
| Requisitos | RF17 |
| Ator | Atendente, Gerente |
| Regras de negócio | RN05, RN06 |
| Tabelas | ordens_servico, historico_transicoes, pecas_usadas, movimentacoes_estoque |
| Especificação | [[Casos de uso]], [[Histórias de usuário]], [[Requisitos]], [[Modelo de dados]] |

## Critérios de aceitação

| # | Critério | Status |
|---|---|---|
| CA01 | Em qualquer estado antes de `ENTREGUE`, cancelar leva a OS para `CANCELADA` | ✅ Concluído (testes automatizados, 2026-12-09) |
| CA02 | Motivo é obrigatório e a ação pede confirmação | ✅ Concluído (testes automatizados, 2026-12-09) |
| CA03 | OS `ENTREGUE` ou já `CANCELADA` não pode ser cancelada | ✅ Concluído (testes automatizados, 2026-12-09) |
| CA04 | Só atendente e gerente cancelam (RN06) | ✅ Concluído (testes automatizados, 2026-12-09) |
| CA05 | Peças lançadas voltam ao estoque, com opção de marcar "não devolver" e registrar o motivo (D8) | ✅ Concluído (testes automatizados, 2026-12-09) |
| CA06 | O estorno das peças acontece na mesma transação do cancelamento | ✅ Concluído (testes automatizados, 2026-12-09) |

Legenda: 🔲 Pendente · 🔄 Em progresso · ✅ Concluído · ❌ Descartado. ⚠️ = fluxo deduzido, conferir com o documento oficial.

## API

| Método | Caminho (`/api/v1`) | Perfis | O que faz |
|---|---|---|---|
| POST | `/os/:id/cancelar` | Atendente, Gerente | Cancela com motivo e estorna as peças na mesma transação (decisão 008) |

Contrato completo em [[Endpoints]].

## Telas

- **T22 Cancelar OS (diálogo com motivo)** — `diálogo sobre T15` (Atendente, Gerente)

Catálogo completo em [[Mapa de telas]].

## Dependências

- [[013 - Registrar peças usadas]]

## Tarefas

As tarefas desta feature ficam no [[CHECKLIST]], na seção da fase.

## Notas técnicas

Extensão de UC16. Já existe a regra de transição em `StatusOrdemServico`.
