---
tipo: nota
data: 2026-12-08
---

# S7 · Diagrama de pacotes do diagnóstico e orçamento

Semana 7. Features [[008 - Registrar diagnóstico]] e [[009 - Montar orçamento]]. Tipo: **pacotes**.

```mermaid
flowchart TD
  subgraph AP["mobile/lib/features"]
    AO["ordem_servico"]
    AS["servicos"]
    APE["pecas"]
  end
  subgraph BK["backend/src/modules"]
    OS["os<br/>transicoes e orcamento"]
    SE["servicos"]
    PE["pecas"]
    US["usuarios"]
  end
  DB[("Postgres")]

  AO -.->|"escolhe serviço"| AS
  AO -.->|"escolhe peça"| APE
  AO ==>|"HTTPS + JWT"| OS
  AS ==> SE
  APE ==> PE
  OS -.-> US
  OS -->|"transação"| DB
  SE --> DB
  PE --> DB

  classDef app fill:#DBEAFE,stroke:#1E40AF,color:#0F172A
  classDef api fill:#FEF3C7,stroke:#B45309,color:#7C2D12
  class AO,AS,APE app
  class OS,SE,PE,US api
```

## Legenda

| Elemento | Significa |
|---|---|
| Caixa grande | Um pacote |
| Seta tracejada | A origem **usa** o destino |
| Seta cheia | Lê e grava no banco |
| Seta grossa | Chamada pela rede |
| Azul / âmbar | App / backend |

## O que o diagrama diz

O módulo `os` não importa `servicos` nem `pecas`: lê os preços na própria transação em que grava os itens.

## O que **não** aparece

Estoque: orçar não baixa saldo.
