---
tipo: nota
data: 2026-12-09
---

# S11 · Diagrama de pacotes das peças usadas

Feature [[013 - Registrar peças usadas]]. Tipo: **pacotes**.

```mermaid
flowchart TD
  AO["app: ordem_servico"] ==> OS["backend: os"]
  OS -.->|"baixa e estorno"| PC["backend: pecas"]
  OS -.-> AV["backend: avisos"]
  OS --> DB[("Postgres")]
  PC --> DB
```

## Legenda

| Elemento | Significa |
|---|---|
| Caixa grande | Um pacote |
| Seta grossa | Chamada pela rede |
| Seta cheia | Lê ou grava no banco |
| Seta tracejada | A origem **usa** o destino |

## O que o diagrama diz

A OS abre a transação e chama o módulo de peças pela porta pública dele.

## O que **não** aparece

A tela de avisos do almoxarife, que já existia.
