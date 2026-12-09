---
tipo: nota
data: 2026-12-09
---

# S11 · Lançamento de peça

Semana 11. Feature [[013 - Registrar peças utilizadas]]. Tipo: **sequência**.

```mermaid
sequenceDiagram
  actor M as Mecânico
  participant A as App
  participant API
  participant DB as Postgres
  M->>A: lança a peça
  A->>API: POST /os/:id/pecas-usadas
  API->>DB: trava a OS e confere o aprovado
  alt há saldo
    API->>DB: baixa o saldo e grava a movimentação
    API-->>A: OS atualizada
  else sem saldo
    API->>DB: avisa o almoxarife
    API-->>A: 409 saldo insuficiente
  end
```

## Legenda

| Elemento | Significa |
|---|---|
| Boneco / retângulo | Quem participa |
| Seta cheia | Pedido |
| Seta tracejada | Resposta |
| Caixa `alt` | Caminhos alternativos |

## O que o diagrama diz

A baixa é condicional ao saldo, na mesma transação; duas OS disputando a mesma peça nunca deixam o saldo negativo.

## O que **não** aparece

Remover o lançamento, que devolve o saldo; e a recusa de peça fora do orçamento aprovado.
