---
tipo: nota
data: 2026-12-09
---

# S12 · Diagrama de classes do pagamento

Feature [[015 - Entregar e registrar pagamento]]. Tipo: **classes**.

```mermaid
classDiagram
  class Pagamento {
    +FormaDePagamento forma
    +int valorCentavos
  }
  class FormaDePagamento {
    <<enumeration>>
    dinheiro
    cartao
    pix
  }
  OrdemServico *-- "*" Pagamento
  Pagamento --> FormaDePagamento
```

## Legenda

| Elemento | Significa |
|---|---|
| Caixa | Uma classe |
| Losango cheio | O todo é feito das partes |
| Seta | A classe guarda a outra |
| `*` | Vários |

## O que o diagrama diz

Uma entrega pode ter vários pagamentos; valores em centavos inteiros.

## O que **não** aparece

O total a pagar, calculado pela API.
