---
tipo: nota
data: 2026-12-09
---

# S12 · Fim do ciclo da OS

Semanas 12 e 13. Features [[014 - Concluir OS]], [[015 - Entregar e registrar pagamento]] e [[017 - Cancelar OS]]. Tipo: **sequência**.

```mermaid
sequenceDiagram
  actor M as Mecânico
  actor A as Atendente ou Gerente
  participant API
  participant DB as Postgres
  M->>API: POST /os/:id/concluir
  API->>DB: CONCLUIDA e aviso ao atendente
  alt entrega
    A->>API: POST /os/:id/entregar (pagamentos)
    API->>DB: a soma é igual ao total? grava e ENTREGUE
  else cancelamento
    A->>API: POST /os/:id/cancelar (motivo)
    API->>DB: devolve as peças e CANCELADA
  end
  API-->>A: OS atualizada
```

## Legenda

| Elemento | Significa |
|---|---|
| Boneco / retângulo | Quem participa |
| Seta cheia | Pedido |
| Seta tracejada | Resposta |
| Caixa `alt` | Caminhos alternativos |

## O que o diagrama diz

Cada passo é uma transação com a OS travada. Entregue e cancelada são estados finais.

## O que **não** aparece

Cancelar em estados anteriores à conclusão, que segue o mesmo caminho; e as peças marcadas para não devolver. Só o atendente entrega.
