---
tipo: nota
data: 2026-12-09
---

# S14 · Consulta e faturamento

Semana 14. Features [[016 - Consultar OS]] e [[019 - Ver faturamento]]. Tipo: **sequência**.

```mermaid
sequenceDiagram
  actor U as Atendente ou Gerente
  participant A as App
  participant API
  participant DB as Postgres
  U->>A: filtros
  A->>API: GET /os
  API->>DB: lê (o mecânico só vê a fila)
  U->>A: período (só o gerente)
  A->>API: GET /faturamento
  API->>DB: OS entregues no período
  API-->>A: total, ticket médio e detalhamento
```

## Legenda

| Elemento | Significa |
|---|---|
| Boneco / retângulo | Quem participa |
| Seta cheia | Pedido |
| Seta tracejada | Resposta |
| Caixa `alt` | Caminhos alternativos |

## O que o diagrama diz

Nada é gravado. O período usa o calendário de São Paulo; o faturamento conta pela data de entrega.

## O que **não** aparece

O histórico de transições, lido por GET /os/:id/historico.
