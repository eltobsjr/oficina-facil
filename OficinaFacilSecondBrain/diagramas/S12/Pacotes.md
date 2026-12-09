---
tipo: nota
data: 2026-12-09
---

# S12 · Diagrama de pacotes do fim do ciclo

Features [[014 - Concluir OS]], [[015 - Entregar e registrar pagamento]] e [[017 - Cancelar OS]]. Tipo: **pacotes**.

```mermaid
flowchart TD
  AO["app: ordem_servico<br/>execução, entrega, cancelamento"] ==> OS["backend: os"]
  OS -.->|"estorno"| PC["backend: pecas"]
  OS -.->|"OS concluída"| AV["backend: avisos"]
  OS --> DB[("Postgres")]
```

## Legenda

| Elemento | Significa |
|---|---|
| Caixa grande | Um pacote |
| Seta grossa | Chamada pela rede |
| Seta cheia | Lê ou grava no banco |
| Seta tracejada | A origem **usa** o destino |

## O que o diagrama diz

Concluir, entregar e cancelar são mudanças de estado da própria OS; não há módulo novo.

## O que **não** aparece

O Realtime que entrega o aviso (ver S8).
