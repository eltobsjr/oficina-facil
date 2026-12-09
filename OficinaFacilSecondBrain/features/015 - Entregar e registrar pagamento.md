---
tipo: feature
data: 2026-10-30
status: concluida
fase: F7
uc: "UC15"
us: "US16"
rf: "RF15"
---

# 015 — Entregar e registrar pagamento

## Objetivo

Entregar **UC15 — Entregar e registrar pagamento** para o ator **Atendente**. Fluxo completo (principal, alternativos e exceções) em [[Casos de uso]], seção UC15.

## Diagrama

Esboço do comportamento (diagrama de sequência), antes de codar. Tudo vem de [[Casos de uso]], [[Modelo de dados]] e [[Endpoints]]; o que é ⚠️ continua a confirmar.

```mermaid
sequenceDiagram
  actor U as Atendente
  participant A as App Flutter
  participant API as API Express
  participant DB as Postgres (RLS)
  U->>A: formas e valores recebidos
  A->>API: POST /os/:id/entregar com pagamentos[]
  API->>DB: OS está em CONCLUIDA?
  API->>API: soma dos pagamentos = total? (centavos)
  alt soma diferente ou estado errado
    API-->>A: 409 ou 422, nada é gravado
  else (uma única transação)
    API->>DB: INSERT pagamentos (só inserção)
    API->>DB: UPDATE ordens_servico: ENTREGUE e quem entregou
    API->>DB: INSERT historico_transicoes
    API-->>A: 200
  end
```

### Impacto no sistema

- **Escreve:** `pagamentos`, `ordens_servico`, `historico_transicoes`. **Estado:** `CONCLUIDA` → `ENTREGUE` (terminal, RN05 e RN08).
- **Impacto real:** é o único lugar onde entra dinheiro no sistema; o faturamento (019) soma exatamente estes registros.
- **Regra protegida:** pagamentos são só de inserção (gatilho do banco barra alteração); sem troco no sistema.
- **Quem depende desta:** [[019 - Ver faturamento]].

## Referências

| Item | Valor |
|---|---|
| Fase | F7 — Concluir, entregar e cancelar |
| Caso de uso | UC15 |
| Histórias | US16 |
| Requisitos | RF15 |
| Ator | Atendente |
| Regras de negócio | RN05, RN08 |
| Tabelas | pagamentos, ordens_servico, historico_transicoes |
| Especificação | [[Casos de uso]], [[Histórias de usuário]], [[Requisitos]], [[Modelo de dados]] |

## Critérios de aceitação

| # | Critério | Status |
|---|---|---|
| CA01 | Entregar com pagamentos cuja soma é igual ao total (orçamento mais complementos aprovados) leva a OS de `CONCLUIDA` para `ENTREGUE`, tudo na mesma transação | ✅ Concluído (testes automatizados, 2026-12-09) |
| CA02 | Registra forma, valor, data/hora e quem entregou | ✅ Concluído (testes automatizados, 2026-12-09) |
| CA03 | Soma diferente do total (a menos ou a mais) é recusada e a OS continua em `CONCLUIDA` | ✅ Concluído (testes automatizados, 2026-12-09) |
| CA04 | OS fora de `CONCLUIDA` não pode ser entregue | ✅ Concluído (testes automatizados, 2026-12-09) |
| CA05 | `ENTREGUE` é estado final | ✅ Concluído (testes automatizados, 2026-12-09) |
| CA06 | Vários pagamentos (formas diferentes) na mesma entrega | ✅ Concluído (testes automatizados, 2026-12-09) |
| CA07 | Com total zero (desconto integral), entrega sem nenhum pagamento ⚠️ | ✅ Concluído (testes automatizados, 2026-12-09) |

Legenda: 🔲 Pendente · 🔄 Em progresso · ✅ Concluído · ❌ Descartado. ⚠️ = fluxo deduzido, conferir com o documento oficial.

## API

| Método | Caminho (`/api/v1`) | Perfis | O que faz |
|---|---|---|---|
| POST | `/os/:id/entregar` | Atendente | Corpo com `pagamentos[]` (forma, valor); exige soma igual ao total e leva a `ENTREGUE` numa transação |

Contrato completo em [[Endpoints]].

## Telas

- **T21 Pagamento e entrega** — `/os/:id/entrega` (Atendente)

Catálogo completo em [[Mapa de telas]].

## Dependências

- [[014 - Concluir OS]]

## Tarefas

As tarefas desta feature ficam no [[CHECKLIST]], na seção da fase.

## Notas técnicas

Decisão 009 revisada: pagamentos só são gravados no ato da entrega, sem estado intermediário de pagamento parcial.
