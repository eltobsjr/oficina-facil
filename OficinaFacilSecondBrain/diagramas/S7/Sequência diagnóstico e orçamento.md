---
tipo: nota
data: 2026-12-08
---

# S7 · Sequência do diagnóstico ao orçamento confirmado

Features [[008 - Registrar diagnóstico]] e [[009 - Montar orçamento]]. Tipo: **sequência**.

```mermaid
sequenceDiagram
  autonumber
  actor M as Mecânico
  actor A as Atendente
  box rgb(239,246,255) App
    participant F as Telas de OS
  end
  box rgb(255,249,235) Backend
    participant API as Módulo os
  end
  box rgb(236,253,243) Supabase
    participant DB as Postgres
  end
  M->>F: texto, serviços e peças
  F->>API: POST /os/:id/diagnostico
  API->>DB: trava a OS, grava e passa a DIAGNOSTICADA
  A->>F: itens e desconto
  F->>API: PUT /os/:id/orcamento
  API->>DB: grava itens com o preço do catálogo
  API-->>F: subtotal, desconto e total
  F->>API: POST /os/:id/orcamento/confirmar
  alt desconto acima de 10% sem autorização
    API-->>F: 409, o rascunho fica salvo
  else liberado
    API->>DB: AGUARDANDO_APROVACAO e histórico
    API-->>F: 200
  end
```

## Legenda

| Elemento | Significa |
|---|---|
| Boneco / caixa no topo | Pessoa / objeto |
| Número | A ordem dos passos |
| Seta cheia / tracejada | Chamada / retorno |
| `alt` | Caminhos alternativos |

## O que o diagrama diz

Cada gravação trava a OS: dois cliques não geram duas transições.

## O que **não** aparece

O rascunho do diagnóstico e o pedido de autorização de desconto (010).
