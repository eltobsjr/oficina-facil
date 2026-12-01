---
tipo: nota
data: 2026-12-01
---

# S5 · Diagrama de sequência de serviços

Feature [[005 - Gerir serviços]]. Tipo: **sequência**. Cenário: o gerente cadastra um serviço, e o código pode já existir.

```mermaid
sequenceDiagram
  autonumber
  actor G as Gerente
  box rgb(239,246,255) App
    participant F as ServicoFormPage
  end
  box rgb(255,249,235) Backend
    participant API as servicosRouter
    participant S as ServicoServicos
  end
  box rgb(236,253,243) Supabase
    participant DB as Postgres
  end
  G->>F: código, descrição, valor e tempo
  F->>F: valor em centavos inteiros, maior que zero
  F->>API: POST /servicos
  API->>API: valida com Zod (422 se inválido)
  API->>S: criar(dados)
  S->>DB: grava o serviço
  alt código já existe
    DB-->>S: código repetido
    S-->>F: 409 com o serviço existente
    F-->>G: aviso no campo Código
  else código novo
    DB-->>S: serviço gravado
    S-->>F: 201, serviço criado
    F-->>G: volta para a lista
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

## O que o diagrama diz

O app confere o valor para ajudar a pessoa, mas quem decide é a API (e o banco recusa valor zero mesmo se a API falhar). O valor trafega em **centavos inteiros**, nunca em decimal.

## O que **não** aparece

Alterar o preço e inativar. Alterar o preço não muda orçamentos já montados, porque o item do orçamento guarda o valor do momento (feature 009); o serviço inativo deixa de aparecer na lista do atendente.
