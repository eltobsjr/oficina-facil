---
tipo: nota
data: 2026-12-08
---

# S10 · Diagrama de pacotes da aprovação e da execução

Semana 10. Features [[011 - Registrar aprovação do cliente]] e [[012 - Executar serviço]]. Tipo: **pacotes**.

```mermaid
flowchart TD
  subgraph AP["mobile/lib/features"]
    AO["ordem_servico<br/>resposta e execução"]
    AD["descontos"]
    AV["avisos"]
  end
  subgraph BK["backend/src/modules"]
    OS["os<br/>transições, orçamento<br/>e complemento"]
  end
  DB[("Postgres")]

  AD -.-> AO
  AO ==>|"HTTPS + JWT"| OS
  AD ==> OS
  OS -->|"transação"| DB
  DB ==>|"aviso de complemento"| AV

  classDef app fill:#DBEAFE,stroke:#1E40AF,color:#0F172A
  classDef api fill:#FEF3C7,stroke:#B45309,color:#7C2D12
  class AO,AD,AV app
  class OS api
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

Aprovação e execução não criam módulo novo: são mudanças de estado da própria OS.

## O que **não** aparece

Serviços e peças, que o complemento consulta como o orçamento (ver S7).
