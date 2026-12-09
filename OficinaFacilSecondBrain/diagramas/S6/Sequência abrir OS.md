---
tipo: nota
data: 2026-12-08
---

# S6 · Diagrama de sequência de abrir OS

Feature [[007 - Abrir OS]]. Tipo: **sequência**. Cenário: o atendente abre a OS de um veículo que pode já ter outra em andamento.

```mermaid
sequenceDiagram
  autonumber
  actor A as Atendente
  box rgb(239,246,255) App
    participant F as AbrirOsPage
  end
  box rgb(255,249,235) Backend
    participant API as osRouter
    participant S as Serviço de OS
  end
  box rgb(236,253,243) Supabase
    participant DB as Postgres
  end
  A->>F: cliente, veículo, queixa e quilometragem
  opt quilometragem menor que a do veículo
    F-->>A: aviso, sem impedir
  end
  F->>API: POST /os
  API->>API: valida com Zod (422 se inválido)
  API->>S: abrir(dados, usuário)
  S->>DB: trava o cliente e depois o veículo
  DB-->>S: situação dos dois e OS ativa
  alt cadastro inativo ou OS ativa
    S-->>F: 409, nada é gravado
    F-->>A: motivo e, se houver, a OS existente
  else liberado
    S->>DB: grava OS ABERTA e histórico
    opt quilometragem maior
      S->>DB: atualiza o veículo
    end
    S-->>F: 201 com o número
    F-->>A: mostra a OS aberta
  end
```

## Legenda

| Elemento | Significa |
|---|---|
| Caixa no topo | Um objeto (ou a pessoa) |
| Fundo azul, âmbar, verde | App, backend ou Supabase |
| Número | A ordem dos passos |
| Seta cheia / tracejada | Chamada / retorno |
| `alt` / `opt` | Caminhos alternativos / passo opcional |

## O que o diagrama diz

Tudo entre travar e gravar é uma só transação. A transferência de veículo trava na mesma ordem, e o banco ainda tem um índice que impede duas OS ativas no mesmo veículo.

## O que **não** aparece

Cadastrar cliente ou veículo no meio da abertura, a lista e o detalhe.
