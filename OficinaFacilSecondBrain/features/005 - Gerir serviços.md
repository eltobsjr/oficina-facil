---
tipo: feature
data: 2026-10-30
status: concluída
fase: F4
uc: "UC05"
us: "US05"
rf: "RF05"
---

# 005 — Gerir serviços

## Objetivo

Entregar **UC05 — Gerir serviços** para o ator **Gerente**. Fluxo completo (principal, alternativos e exceções) em [[Casos de uso]], seção UC05.

## Diagrama

Esboço do comportamento (diagrama de sequência), antes de codar. Tudo vem de [[Casos de uso]], [[Modelo de dados]] e [[Endpoints]]; o que é ⚠️ continua a confirmar.

```mermaid
sequenceDiagram
  actor U as Gerente
  participant A as App Flutter
  participant API as API Express
  participant DB as Postgres (RLS)
  U->>A: descrição, valor da mão de obra, tempo estimado
  A->>API: POST /servicos
  API->>API: valida: valor maior que zero (422)
  API->>DB: INSERT servicos
  API-->>A: 201
  opt alterar preço ou inativar
    A->>API: PATCH ou POST /servicos/:id/inativar
    API->>DB: UPDATE servicos
    Note over API,DB: orçamentos já montados mantêm o valor,<br/>serviço inativo some dos orçamentos novos
  end
```

### Impacto no sistema

- **Escreve:** `servicos`.
- **Impacto real:** é o preço que o orçamento (009) usa; a regra de congelar o valor nos itens evita que mudar o catálogo reescreva orçamentos antigos.
- **Quem depende desta:** [[009 - Montar orçamento]].

## Referências

| Item | Valor |
|---|---|
| Fase | F4 — Catálogos e estoque |
| Caso de uso | UC05 |
| Histórias | US05 |
| Requisitos | RF05 |
| Ator | Gerente |
| Regras de negócio | — |
| Tabelas | servicos |
| Especificação | [[Casos de uso]], [[Histórias de usuário]], [[Requisitos]], [[Modelo de dados]] |

## Critérios de aceitação

| # | Critério | Status |
|---|---|---|
| CA01 | Cadastrar serviço com descrição, valor da mão de obra e tempo estimado ⚠️ | ✅ Concluído. Provado no app real em 2026-12-01 (gerente no web, contra o Supabase) e no banco: o serviço criado guarda o valor como inteiro em centavos (15050). |
| CA02 | Valor menor ou igual a zero é recusado | ✅ Concluído. Valor zero ou negativo é recusado na tela, na API (422) e no banco (restrição de checagem); valor decimal também é 422. Visto no app real. |
| CA03 | Alterar o preço não muda orçamentos já montados | ✅ Concluído. Provado com o banco real em 2026-12-01 (`backend/test/integracao/estoque.test.ts`): o item do orçamento guarda o valor do momento, e mudar o preço do serviço não o altera. O orçamento em si nasce na feature 009. |
| CA04 | Serviço inativo não aparece em orçamentos novos | ✅ Concluído. A lista do atendente, que alimenta o orçamento, traz só serviços ativos (teste de API e de tela); o gerente vê todos. A conferência dentro do orçamento acontece na feature 009. |

Legenda: 🔲 Pendente · 🔄 Em progresso · ✅ Concluído · ❌ Descartado. ⚠️ = fluxo deduzido, conferir com o documento oficial.

## API

| Método | Caminho (`/api/v1`) | Perfis | O que faz |
|---|---|---|---|
| GET | `/servicos` | Atendente, Gerente | Lista (ativos para orçamento) |
| POST | `/servicos` | Gerente | Cadastra |
| PATCH | `/servicos/:id` | Gerente | Altera |
| POST | `/servicos/:id/inativar` | Gerente | Inativa |

Contrato completo em [[Endpoints]].

## Telas

- **T08 Lista de serviços** — `/servicos` (Gerente)
- **T09 Formulário de serviço** — `/servicos/novo · /servicos/:id` (Gerente)

Catálogo completo em [[Mapa de telas]].

## Dependências

- [[001 - Autenticar]]

## Tarefas

As tarefas desta feature ficam no [[CHECKLIST]], na seção da fase.

## Notas técnicas

- ⚠️ O **código** do serviço (único) vem do [[Modelo de dados]], mas os CAs não o citam; confirmar com o usuário.
- ⚠️ [[Endpoints]] não tem `GET /servicos/:id`. O app acha o serviço pela lista do gerente, que traz ativos e inativos. Se a lista crescer muito, propor a rota.
- ⚠️ O parâmetro `ativo` da lista (só para o gerente) e a regra "o atendente sempre vê só os ativos" são interpretações de "Lista (ativos para orçamento)"; confirmar.
- Valor em centavos inteiros e tempo em minutos inteiros, ambos maiores que zero. Código repetido devolve 409 `codigo_duplicado` com o cadastro existente.
