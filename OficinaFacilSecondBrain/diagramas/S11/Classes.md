---
tipo: nota
data: 2026-12-09
---

# S11 · Diagrama de classes das peças usadas

Feature [[013 - Registrar peças usadas]]. Tipo: **classes**. Entidades do app.

```mermaid
classDiagram
  class PecaAprovada {
    +String pecaId
    +int aprovada
    +int lancada
    +disponivel() int
  }
  class PecaUsada {
    +String id
    +int quantidade
    +String mecanicoNome
  }
  OrdemServico *-- "*" PecaAprovada
  OrdemServico *-- "*" PecaUsada
```

## Legenda

| Elemento | Significa |
|---|---|
| Caixa | Uma classe |
| Losango cheio | O todo é feito das partes |
| Seta | A classe guarda a outra |
| `*` | Vários |

## O que o diagrama diz

O que pode ser lançado vem do que o cliente aprovou.

## O que **não** aparece

Os atributos da OS (ver S10).
