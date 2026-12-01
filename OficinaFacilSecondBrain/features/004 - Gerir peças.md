---
tipo: feature
data: 2026-10-30
status: concluída
fase: F4
uc: "UC04"
us: "US04, US21"
rf: "RF04, RF22"
---

# 004 — Gerir peças

## Objetivo

Entregar **UC04 — Gerir peças** para o ator **Almoxarife**. Fluxo completo (principal, alternativos e exceções) em [[Casos de uso]], seção UC04.

## Diagrama

Esboço do comportamento (diagrama de sequência), antes de codar. Tudo vem de [[Casos de uso]], [[Modelo de dados]] e [[Endpoints]]; o que é ⚠️ continua a confirmar.

```mermaid
sequenceDiagram
  actor U as Almoxarife
  participant A as App Flutter
  participant API as API Express
  participant DB as Postgres (RLS)
  U->>A: código, descrição, preço e estoque mínimo
  A->>API: POST /pecas
  API->>API: valida: preço maior que zero (422)
  API->>DB: código já existe?
  alt duplicado
    API-->>A: 409
  else novo
    API->>DB: INSERT pecas com saldo 0
    API-->>A: 201
  end
  Note over API,DB: PATCH /pecas/:id nunca aceita saldo.<br/>O saldo só muda por entrada (018) ou baixa (013)
```

### Impacto no sistema

- **Escreve:** `pecas` (saldo nasce 0).
- **Impacto real:** é o catálogo que o orçamento (009), as peças usadas (013) e a entrada (018) consomem; o alerta de estoque baixo (US21) sai daqui.
- **Regra protegida:** RN07 (saldo só por movimentação).
- **Quem depende desta:** [[009 - Montar orçamento]], [[013 - Registrar peças usadas]], [[018 - Dar entrada no estoque]].

## Referências

| Item | Valor |
|---|---|
| Fase | F4 — Catálogos e estoque |
| Caso de uso | UC04 |
| Histórias | US04, US21 |
| Requisitos | RF04, RF22 |
| Ator | Almoxarife |
| Regras de negócio | RN07 |
| Tabelas | pecas |
| Especificação | [[Casos de uso]], [[Histórias de usuário]], [[Requisitos]], [[Modelo de dados]] |

## Critérios de aceitação

| # | Critério | Status |
|---|---|---|
| CA01 | Cadastrar peça com código, descrição, preço e estoque mínimo; nasce com saldo zero ⚠️ | ✅ Concluído. Provado no app real em 2026-12-01 (gerente no web, contra o Supabase) e no banco: a peça nasce com saldo zero e o app não tem campo de saldo. |
| CA02 | Código duplicado é recusado | ✅ Concluído. Código repetido devolve 409 com a peça existente; o banco garante a unicidade (teste de integração). |
| CA03 | Preço menor ou igual a zero é recusado | ✅ Concluído. Preço zero, negativo ou decimal é recusado na tela e na API (422). |
| CA04 | Buscar por código ou descrição e alterar os dados | ✅ Concluído. Busca por código ou descrição e alteração dos dados; provados na API e no app real. |
| CA05 | O saldo só muda por movimentação (entrada UC18 ou baixa UC13), nunca por edição | ✅ Concluído. O `PATCH` é estrito: mandar `saldo` (ou qualquer campo desconhecido) devolve 422, e o formulário só mostra o saldo, sem campo. O banco recusa saldo negativo e o razão é só de inserção (teste de integração). |
| CA06 | Peças abaixo do estoque mínimo aparecem destacadas na listagem (US21) ⚠️ | ✅ Concluído. A lista mostra "Estoque baixo" em texto (não só cor) e tem o filtro "Estoque baixo"; visto no app real com uma peça de saldo zero e mínimo 3. |

Legenda: 🔲 Pendente · 🔄 Em progresso · ✅ Concluído · ❌ Descartado. ⚠️ = fluxo deduzido, conferir com o documento oficial.

## API

| Método | Caminho (`/api/v1`) | Perfis | O que faz |
|---|---|---|---|
| GET | `/pecas` | Atendente, Mecânico, Almoxarife | Lista; `?abaixoDoMinimo=true` para o alerta |
| POST | `/pecas` | Almoxarife | Cadastra (saldo 0) |
| GET | `/pecas/:id` | Almoxarife | Detalha |
| PATCH | `/pecas/:id` | Almoxarife | Altera (sem tocar o saldo) |
| POST | `/pecas/:id/inativar` | Almoxarife | Inativa |

Contrato completo em [[Endpoints]].

## Telas

- **T10 Lista de peças (com alerta de estoque baixo)** — `/pecas` (Almoxarife)
- **T11 Formulário de peça** — `/pecas/novo · /pecas/:id` (Almoxarife)

Catálogo completo em [[Mapa de telas]].

## Dependências

- [[001 - Autenticar]]

## Tarefas

As tarefas desta feature ficam no [[CHECKLIST]], na seção da fase.

## Notas técnicas

- ⚠️ "Abaixo do mínimo" é `saldo < estoque mínimo`, e só peças **ativas** entram no alerta e no filtro `abaixoDoMinimo`. É interpretação da US21; confirmar.
- ⚠️ Atendente e mecânico veem só as peças ativas; o almoxarife vê todas e pode filtrar por `ativo`. Interpretação de [[Endpoints]]; confirmar.
- `POST` e `PATCH` rejeitam campos desconhecidos com 422, o que protege a RN07 (o saldo só muda por movimentação).
- O `index.ts` do módulo expõe `baixarSaldo` e `estornarSaldo`, que rodam dentro da transação de quem chama (features 013 e 017). Já têm teste de concorrência (ver [[018 - Dar entrada no estoque]]).
