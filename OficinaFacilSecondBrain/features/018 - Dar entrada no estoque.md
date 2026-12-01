---
tipo: feature
data: 2026-10-30
status: concluída
fase: F4
uc: "UC18"
us: "US19"
rf: "RF18"
---

# 018 — Dar entrada no estoque

## Objetivo

Entregar **UC18 — Dar entrada no estoque** para o ator **Almoxarife**. Fluxo completo (principal, alternativos e exceções) em [[Casos de uso]], seção UC18.

## Diagrama

Esboço do comportamento (diagrama de sequência), antes de codar. Tudo vem de [[Casos de uso]], [[Modelo de dados]] e [[Endpoints]]; o que é ⚠️ continua a confirmar.

```mermaid
sequenceDiagram
  actor U as Almoxarife
  participant A as App Flutter
  participant API as API Express
  participant DB as Postgres (RLS)
  U->>A: quantidade, custo unitário e nota de origem
  A->>API: POST /pecas/:id/entradas
  API->>API: quantidade maior que zero? (422)
  API->>DB: (transação) UPDATE pecas: saldo + quantidade
  API->>DB: INSERT movimentacoes_estoque (entrada, responsável, data)
  API-->>A: 201
  U->>A: ver razão do estoque
  A->>API: GET /pecas/:id/movimentacoes
```

### Impacto no sistema

- **Escreve:** `pecas` (saldo) e `movimentacoes_estoque`.
- **Impacto real:** é a única forma de aumentar saldo; sem ela a baixa da 013 esbarra em saldo zero. Por isso a 013 depende desta.
- **Cuidado:** feature deduzida (⚠️, decisão 004).
- **Quem depende desta:** [[013 - Registrar peças usadas]].

## Referências

| Item | Valor |
|---|---|
| Fase | F4 — Catálogos e estoque |
| Caso de uso | UC18 |
| Histórias | US19 |
| Requisitos | RF18 |
| Ator | Almoxarife |
| Regras de negócio | RN07 |
| Tabelas | pecas, movimentacoes_estoque |
| Especificação | [[Casos de uso]], [[Histórias de usuário]], [[Requisitos]], [[Modelo de dados]] |

## Critérios de aceitação

| # | Critério | Status |
|---|---|---|
| CA01 | Registrar quantidade, custo unitário e nota de origem soma ao saldo ⚠️ | ✅ Concluído. Provado no app real em 2026-12-01 (gerente no web, contra o Supabase) e no banco: a entrada de 10 unidades levou o saldo a 10, com custo de 2500 centavos e a nota de origem; saldo e soma do razão bateram. |
| CA02 | A entrada fica registrada com data e responsável ⚠️ | ✅ Concluído. A movimentação guarda data, responsável (o usuário do JWT), custo e nota; o app lista as últimas movimentações. Visto no app real e no banco. |
| CA03 | Quantidade menor ou igual a zero é recusada ⚠️ | ✅ Concluído. Quantidade zero, negativa ou decimal é recusada na tela e na API (422) e o saldo não muda; o banco também recusa (restrição de checagem). |
| CA04 | Peça não cadastrada leva o almoxarife ao cadastro (UC04) ⚠️ | ✅ Concluído. A busca de peças sem resultado oferece "Cadastrar peça" (UC04); a entrada só abre a partir de uma peça existente, e peça inexistente devolve 404. |

Legenda: 🔲 Pendente · 🔄 Em progresso · ✅ Concluído · ❌ Descartado. ⚠️ = fluxo deduzido, conferir com o documento oficial.

## API

| Método | Caminho (`/api/v1`) | Perfis | O que faz |
|---|---|---|---|
| POST | `/pecas/:id/entradas` | Almoxarife | Entrada: quantidade, custo e nota |
| GET | `/pecas/:id/movimentacoes` | Almoxarife | Razão do estoque |

Contrato completo em [[Endpoints]].

## Telas

- **T12 Entrada no estoque** — `/pecas/:id/entrada` (Almoxarife)

Catálogo completo em [[Mapa de telas]].

## Dependências

- [[004 - Gerir peças]]

## Tarefas

As tarefas desta feature ficam no [[CHECKLIST]], na seção da fase.

## Notas técnicas

UC18 foi deduzido dos papéis; conferir com o documento oficial.

- ⚠️ A **nota de origem** é obrigatória e o **custo** é um inteiro em centavos, zero ou maior (o banco aceita zero). O CA01 não fixa esses limites; confirmar.
- ⚠️ Entrada em peça **inativa** devolve 409 `peca_inativa`. Regra minha, não está no vault; confirmar.
- A entrada soma ao saldo e grava o razão na mesma transação. O razão (`GET /pecas/:id/movimentacoes`) é paginado, da mais recente para a mais antiga; o app mostra as 20 últimas.
- Concorrência (RN07), provada no banco real: 12 baixas simultâneas numa peça de saldo 5 resultam em exatamente 5 baixas e saldo 0; duas baixas disputando a última unidade têm uma só vencedora; o saldo sempre bate com a soma do razão (`backend/test/integracao/estoque.test.ts`).
