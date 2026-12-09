---
tipo: decisao
data: 2026-10-30
status: aceita
---

# 003 — Ajuste do orçamento e serviço extra

## Contexto

UC11/FA2 (cliente pede ajuste) e UC12/FA1 (serviço extra) pedem retorno de estado que o diagrama de estados não prevê.

## Alternativas consideradas

- (a) Fora do escopo: o cliente só aprova ou recusa
- (b) `AGUARDANDO_APROVACAO` aceita orçamento revisado
- (c) Orçamento complementar durante `EM_EXECUCAO`, com aprovação do cliente

## Decisão

Decidido pelo usuário em 2026-12-08:

- **Antes da aprovação:** o atendente pode reabrir o orçamento; a OS volta de `AGUARDANDO_APROVACAO` para `DIAGNOSTICADA`.
- **Durante a execução:** orçamento complementar. O mecânico pede (texto e itens); o atendente revisa, aplica desconto (mesma regra dos 10%) e registra a resposta do cliente. A OS **continua** `EM_EXECUCAO`; recusado, só o complemento é descartado. A OS não conclui com complemento pendente.
- Vários complementos por OS, um por vez. O atendente recebe aviso do pedido; o mecânico vê a resposta na OS.

## Consequências

- `StatusOrdemServico` ganha a transição `AGUARDANDO_APROVACAO` → `DIAGNOSTICADA`.
- Cada complemento é um orçamento a mais da mesma OS; o total a pagar soma o principal e os complementos aprovados.
- Novo tipo de aviso `COMPLEMENTO_PEDIDO`.
