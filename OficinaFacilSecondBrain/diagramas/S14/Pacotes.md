---
tipo: nota
data: 2026-12-09
---

# S14 · Diagrama de pacotes da consulta e do faturamento

Features [[016 - Consultar OS]] e [[019 - Ver faturamento]]. Tipo: **pacotes**.

```mermaid
flowchart TD
  AO["app: ordem_servico<br/>busca e histórico"] ==> OS["backend: os"]
  AF["app: faturamento"] ==> FT["backend: faturamento"]
  AF -.->|"abre a OS"| AO
  OS --> DB[("Postgres")]
  FT --> DB
```

## Legenda

| Elemento | Significa |
|---|---|
| Caixa grande | Um pacote |
| Seta grossa | Chamada pela rede |
| Seta cheia | Lê ou grava no banco |
| Seta tracejada | A origem **usa** o destino |

## O que o diagrama diz

O faturamento é um módulo próprio, que só lê.

## O que **não** aparece

A autenticação, igual em todas as rotas.
