---
tipo: nota
data: 2026-12-09
---

# S14 · Diagrama de classes do faturamento

Features [[016 - Consultar OS]] e [[019 - Ver faturamento]]. Tipo: **classes**.

```mermaid
classDiagram
  class Faturamento {
    +int totalCentavos
    +int quantidade
    +int ticketMedioCentavos
  }
  class TotalPorNome {
    +String nome
    +int totalCentavos
  }
  class OsFaturada {
    +int numero
    +int totalCentavos
  }
  class FiltroDeOs {
    +int numero
    +String cliente
    +String placa
    +Periodo periodo
  }
  Faturamento *-- "*" TotalPorNome
  Faturamento *-- "*" OsFaturada
```

## Legenda

| Elemento | Significa |
|---|---|
| Caixa | Uma classe |
| Losango cheio | O todo é feito das partes |
| Seta | A classe guarda a outra |
| `*` | Vários |

## O que o diagrama diz

O mesmo par nome e total serve às três quebras (forma, mecânico e serviço).

## O que **não** aparece

A classe Transicao, do histórico.
