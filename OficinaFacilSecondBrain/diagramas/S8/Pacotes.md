---
tipo: nota
data: 2026-12-08
---

# S8 · Diagrama de pacotes do desconto e dos avisos

Semana 8. Feature [[010 - Autorizar desconto]]. Tipo: **pacotes**.

```mermaid
flowchart TD
  subgraph AP["mobile/lib/features"]
    AD["descontos"]
    AV["avisos"]
    AO["ordem_servico"]
  end
  subgraph BK["backend/src/modules"]
    OS["os<br/>orçamento e autorização"]
    BV["avisos"]
  end
  DB[("Postgres<br/>e Realtime")]

  AD -.->|"usa a entidade do orçamento"| AO
  AD -.->|"recarrega ao chegar aviso"| AV
  AO ==>|"HTTPS + JWT"| OS
  AD ==> OS
  AV ==> BV
  OS -->|"transação"| DB
  BV --> DB
  DB ==>|"aviso novo"| AV

  classDef app fill:#DBEAFE,stroke:#1E40AF,color:#0F172A
  classDef api fill:#FEF3C7,stroke:#B45309,color:#7C2D12
  class AD,AV,AO app
  class OS,BV api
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

O pedido de desconto mora no módulo `os`, porque muda o orçamento na mesma transação. O aviso novo chega ao app pelo Realtime.

## O que **não** aparece

Os módulos que não mudaram nesta semana.
