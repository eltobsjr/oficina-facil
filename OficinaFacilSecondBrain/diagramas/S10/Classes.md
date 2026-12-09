---
tipo: nota
data: 2026-12-08
---

# S10 · Diagrama de classes da resposta e da execução

Features [[011 - Registrar aprovação do cliente]] e [[012 - Executar serviço]]. Tipo: **classes**. Entidades do app.

```mermaid
classDiagram
  class OrdemServico {
    +StatusOrdemServico status
    +complementoPendente() Complemento
  }
  class Complemento {
    +int numero
    +SituacaoDoComplemento situacao
    +String pedido
  }
  class Observacao {
    +String texto
    +String autorNome
    +DateTime criadoEm
  }
  class RespostaDoCliente {
    +bool aprovada
    +FormaDeContato contato
    +int totalCentavos
    +String motivo
  }
  class SituacaoDoComplemento {
    <<enumeration>>
    pedido
    aprovado
    recusado
  }
  OrdemServico *-- "*" Complemento
  OrdemServico *-- "*" Observacao
  Complemento --> "1" Orcamento
  Complemento --> SituacaoDoComplemento
```

## Legenda

| Elemento | Significa |
|---|---|
| Caixa | Uma classe; `<<enumeration>>` é uma lista fechada de valores |
| Losango cheio | O todo é feito das partes |
| Seta | A classe guarda a outra |
| `0..1`, `*` | Nenhum ou um, vários |

## O que o diagrama diz

O complemento é um orçamento com número, situação e o pedido do mecânico; por isso as telas de orçamento e de resposta servem para os dois.

## O que **não** aparece

Os atributos do orçamento (ver a classe da S7).
