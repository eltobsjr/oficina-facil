---
tipo: nota
data: 2026-12-08
---

# S6 · Diagrama de pacotes da abertura de OS

Semana 6 (07/12 a 13/12). Features [[007 - Abrir OS]], [[002 - Gerir clientes]] e [[003 - Gerir veículos]]. Tipo: **pacotes**.

```mermaid
flowchart TD
  subgraph AP["mobile/lib/features"]
    AO["ordem_servico<br/>presentation, domain, data"]
    AC["clientes"]
    AV["veiculos"]
  end
  subgraph BK["backend/src/modules"]
    OS["os<br/>routes, service, repository"]
    CL["clientes"]
    VE["veiculos"]
    US["usuarios<br/>login e perfis"]
  end
  DB[("Postgres")]

  AO -.->|"escolhe cliente"| AC
  AO -.->|"escolhe veículo"| AV
  AO ==>|"HTTPS + JWT"| OS
  OS -.-> US
  CL -.-> US
  VE -.-> US
  VE -.-> CL
  OS -->|"transação"| DB
  CL --> DB
  VE --> DB

  classDef app fill:#DBEAFE,stroke:#1E40AF,color:#0F172A
  classDef api fill:#FEF3C7,stroke:#B45309,color:#7C2D12
  class AO,AC,AV app
  class OS,CL,VE,US api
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

O módulo `os` não importa `clientes` nem `veiculos`: ele lê e trava essas linhas na própria transação, para a checagem e a gravação acontecerem juntas.

## O que **não** aparece

Serviços, peças e o orçamento, que ainda não se ligam à OS.
