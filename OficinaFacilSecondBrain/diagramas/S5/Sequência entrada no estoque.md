---
tipo: nota
data: 2026-12-01
---

# S5 · Diagrama de sequência da entrada no estoque

Feature [[018 - Dar entrada no estoque]]. Tipo: **sequência**. Cenário: o almoxarife registra a chegada de peças e o saldo sobe, com o razão gravado junto.

```mermaid
sequenceDiagram
  autonumber
  actor A as Almoxarife
  box rgb(239,246,255) App
    participant F as EntradaEstoquePage
  end
  box rgb(255,249,235) Backend
    participant API as pecasRouter
    participant S as ServicoPecas
  end
  box rgb(236,253,243) Supabase
    participant DB as Postgres
  end
  A->>F: quantidade, custo e nota de origem
  F->>API: POST /pecas/:id/entradas
  API->>S: registrarEntrada(id, dados, usuário)
  S->>DB: a peça existe e está ativa?
  alt peça inexistente ou inativa
    DB-->>S: não
    S-->>F: 404 ou 409
    F-->>A: mostra o erro
  else peça ativa
    Note over S,DB: uma transação
    S->>DB: UPDATE pecas, saldo = saldo + quantidade
    S->>DB: INSERT movimentacoes_estoque (ENTRADA)
    DB-->>S: peça com o saldo novo
    S-->>F: 201, peça e movimentação
    F-->>A: saldo atualizado e razão
  end
```

## Legenda

| Elemento | Significa |
|---|---|
| Caixa no topo | Um objeto (ou a pessoa) |
| Fundo azul, âmbar, verde | O objeto está no app, no backend ou no Supabase |
| Número | A ordem dos passos |
| Seta cheia / tracejada | Chamada / retorno |
| `alt` | Dois caminhos possíveis |
| `Note` | Que os dois passos acontecem juntos |

## O que o diagrama diz

O saldo não é editado: ele sobe por uma entrada e **sempre** deixa uma linha no razão, na mesma transação. Por isso o saldo é igual à soma do razão. A quantidade precisa ser maior que zero (a tela e a API recusam, e o banco também).

## O que **não** aparece

A baixa (`baixarSaldo`) usa `UPDATE ... WHERE saldo >= quantidade`, o que impede o saldo negativo mesmo com várias baixas ao mesmo tempo (provado com 12 baixas simultâneas). Ela só passa a ser chamada na fase 6, pelas peças usadas.
