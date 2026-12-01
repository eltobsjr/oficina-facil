---
tipo: nota
data: 2026-12-01
---

# S5 · Diagrama de pacotes de serviços, peças e estoque

Semana 5 (30/11 a 06/12), que também cobre o que o plano previa para a semana 4: serviços, peças e entrada no estoque, do banco à tela. Features: [[005 - Gerir serviços]], [[004 - Gerir peças]] e [[018 - Dar entrada no estoque]]. Tipo: **pacotes**.

**Para que serve:** mostrar onde a regra do estoque mora e quem poderá usá-la nas próximas fases.

```mermaid
flowchart TD
  subgraph BK["backend/src/modules"]
    direction TB
    subgraph BS["servicos"]
      direction TB
      SI["index.ts<br/>a única porta"]
      SS["routes, service,<br/>repository"]
    end
    subgraph BP["pecas"]
      direction TB
      PI["index.ts<br/>porta: rotas, baixarSaldo,<br/>estornarSaldo"]
      PS["routes, service,<br/>repository"]
    end
    OR["ordens (fase 5 e 6)<br/>peças usadas e cancelamento"]
  end

  subgraph AP["mobile/lib/features"]
    direction TB
    AS["servicos<br/>presentation, domain, data"]
    AP2["pecas<br/>presentation, domain, data"]
  end

  SI -.-> SS
  PI -.-> PS
  OR -.->|"baixa e estorna na própria transação"| PI
  AS ==>|"HTTPS + JWT"| SI
  AP2 ==>|"HTTPS + JWT"| PI

  classDef app fill:#DBEAFE,stroke:#1E40AF,color:#0F172A
  classDef api fill:#FEF3C7,stroke:#B45309,color:#7C2D12
  classDef futuro fill:#F1F5F9,stroke:#64748B,color:#334155,stroke-dasharray: 4 3
  class AS,AP2 app
  class SI,SS,PI,PS api
  class OR futuro
```

## Legenda

| Elemento | Significa |
|---|---|
| Caixa grande | Um pacote |
| Seta tracejada | A origem **usa** o destino |
| Seta grossa | Chamada pela rede |
| Azul / âmbar | App / backend |
| Cinza tracejado | Ainda não existe (próximas fases) |

## O que o diagrama diz

- O saldo da peça só muda dentro do módulo `pecas`: pela entrada (018) ou por `baixarSaldo` e `estornarSaldo`, que já estão prontas e testadas, mas que só serão chamadas quando as peças usadas e o cancelamento existirem.
- Essas duas funções rodam **dentro da transação de quem chama**, para a baixa do estoque e o lançamento da peça na OS acontecerem juntos ou não acontecerem.
- Serviços e peças são catálogos independentes: um não importa o outro.

## O que **não** aparece

O módulo `ordens` ainda não existe; o pacote cinza só mostra por que `baixarSaldo` e `estornarSaldo` ficam na porta de `pecas`.
