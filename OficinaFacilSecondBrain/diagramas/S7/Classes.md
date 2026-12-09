---
tipo: nota
data: 2026-12-08
---

# S7 · Diagrama de classes do orçamento

Features [[008 - Registrar diagnóstico]] e [[009 - Montar orçamento]]. Tipo: **classes**. Entidades do app.

```mermaid
classDiagram
  class OrdemServico {
    +String diagnostico
    +bool diagnosticoFinalizado
  }
  class Orcamento {
    +int descontoCentavos
    +subtotalCentavos() int
    +totalCentavos() int
    +exigeAutorizacao() bool
  }
  class ItemDoOrcamento {
    +TipoDeItem tipo
    +String id
    +String descricao
    +int quantidade
    +int valorUnitarioCentavos
  }
  class TipoDeItem {
    <<enumeration>>
    servico
    peca
  }
  OrdemServico --> "0..1" Orcamento
  OrdemServico --> "*" ItemDoOrcamento : itens do diagnóstico
  Orcamento *-- "*" ItemDoOrcamento
  ItemDoOrcamento --> TipoDeItem
```

## Legenda

| Elemento | Significa |
|---|---|
| Caixa | Uma classe; `<<enumeration>>` é uma lista fechada de valores |
| Losango cheio | O orçamento é feito dos itens |
| Seta | A classe guarda a outra |
| `0..1`, `*` | Nenhum ou um, vários |

## O que o diagrama diz

O app soma para mostrar na hora, mas quem vale é o servidor, que recalcula ao gravar.

## O que **não** aparece

Os demais atributos da OS (ver a classe da S6) e a autorização de desconto (010).
