---
tipo: nota
data: 2026-12-08
---

# S8 · Sequência da autorização de desconto

Feature [[010 - Autorizar desconto]]. Tipo: **sequência**.

```mermaid
sequenceDiagram
  autonumber
  actor A as Atendente
  actor G as Gerente
  box rgb(239,246,255) App
    participant F as Telas
  end
  box rgb(255,249,235) Backend
    participant API as Módulo os
  end
  box rgb(236,253,243) Supabase
    participant DB as Postgres e Realtime
  end
  A->>F: pede autorização
  F->>API: POST /os/:id/orcamento/solicitacao-desconto
  API->>DB: solicitação PENDENTE e aviso ao gerente
  DB-->>F: aviso chega ao gerente
  G->>F: aprova (o valor ou menor) ou recusa
  F->>API: POST /solicitacoes-desconto/:id/decisao
  alt orçamento mudou depois do pedido
    API-->>F: 409
  else vale
    API->>DB: grava a decisão e o aviso ao atendente
    DB-->>F: aviso chega ao atendente
    F-->>A: a tela se atualiza sozinha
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

Ninguém espera na tela do outro: o gerente decide da própria sessão e o resultado chega por aviso.

## O que **não** aparece

A lista de notificações e a marcação como lido.
