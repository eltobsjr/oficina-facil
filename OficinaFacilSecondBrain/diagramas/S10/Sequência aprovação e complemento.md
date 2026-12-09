---
tipo: nota
data: 2026-12-08
---

# S10 · Sequência da aprovação ao orçamento complementar

Features [[011 - Registrar aprovação do cliente]] e [[012 - Executar serviço]]. Tipo: **sequência**.

```mermaid
sequenceDiagram
  autonumber
  actor A as Atendente
  actor M as Mecânico
  box rgb(239,246,255) App
    participant F as Telas de OS
  end
  box rgb(255,249,235) Backend
    participant API as Módulo os
  end
  A->>F: resposta do cliente
  F->>API: POST /os/:id/aprovacao com o total visto
  alt o total mudou
    API-->>F: 409
  else recusou
    API-->>F: CANCELADA
  else aprovou
    API-->>F: APROVADA
  end
  M->>F: inicia o serviço
  F->>API: POST /os/:id/execucao
  M->>F: achou um serviço extra
  F->>API: POST /os/:id/complementos
  API-->>A: aviso de complemento
  A->>F: revisa e registra a resposta
  F->>API: POST /os/:id/complementos/:complementoId/resposta
  API-->>F: complemento aprovado ou recusado, OS segue em execução
```

## Legenda

| Elemento | Significa |
|---|---|
| Boneco / caixa no topo | Pessoa / objeto |
| Número | A ordem dos passos |
| Seta cheia / tracejada | Chamada / retorno |
| `alt` | Caminhos alternativos |

## O que o diagrama diz

A recusa do orçamento principal cancela a OS; a do complemento descarta só o complemento.

## O que **não** aparece

A revisão do orçamento antes da resposta, as observações e o desconto do complemento, que segue a regra da S8.
