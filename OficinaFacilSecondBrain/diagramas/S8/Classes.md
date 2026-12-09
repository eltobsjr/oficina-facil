---
tipo: nota
data: 2026-12-08
---

# S8 · Diagrama de classes do desconto e dos avisos

Feature [[010 - Autorizar desconto]]. Tipo: **classes**. Entidades do app.

```mermaid
classDiagram
  class Orcamento {
    +int descontoCentavos
    +exigeAutorizacao() bool
  }
  class AutorizacaoDeDesconto {
    +StatusDaAutorizacao status
    +int descontoSolicitadoCentavos
    +int descontoAutorizadoCentavos
  }
  class SolicitacaoDeDesconto {
    +int osNumero
    +int complementoNumero
    +bool decidivel
  }
  class StatusDaAutorizacao {
    <<enumeration>>
    pendente
    aprovada
    recusada
  }
  class Aviso {
    +TipoDeAviso tipo
    +bool lido
  }
  Orcamento --> "0..1" AutorizacaoDeDesconto
  AutorizacaoDeDesconto --> StatusDaAutorizacao
  SolicitacaoDeDesconto --> StatusDaAutorizacao
```

## Legenda

| Elemento | Significa |
|---|---|
| Caixa | Uma classe; `<<enumeration>>` é uma lista fechada de valores |
| Losango cheio | O todo é feito das partes |
| Seta | A classe guarda a outra |
| `0..1`, `*` | Nenhum ou um, vários |

## O que o diagrama diz

O atendente vê a autorização dentro do orçamento; o gerente vê a mesma coisa como uma solicitação numa lista.

## O que **não** aparece

A ligação do aviso com a OS e os repositórios.
