---
tipo: feature
data: 2026-10-30
status: concluida
fase: F6
uc: "UC12"
us: "US13"
rf: "RF12"
---

# 012 — Executar serviço

## Objetivo

Entregar **UC12 — Executar serviço** para o ator **Mecânico**. Fluxo completo (principal, alternativos e exceções) em [[Casos de uso]], seção UC12.

## Diagrama

Esboço do comportamento (diagrama de sequência), antes de codar. Tudo vem de [[Casos de uso]], [[Modelo de dados]] e [[Endpoints]]; o que é ⚠️ continua a confirmar.

```mermaid
sequenceDiagram
  actor U as Mecânico
  participant A as App Flutter
  participant API as API Express
  participant DB as Postgres (RLS)
  U->>A: Iniciar execução
  A->>API: POST /os/:id/execucao
  API->>DB: OS está em APROVADA?
  alt não aprovada
    API-->>A: 409
  else (transação)
    API->>DB: UPDATE ordens_servico: EM_EXECUCAO e data de início
    API->>DB: INSERT historico_transicoes
    API-->>A: 200
  end
  U->>A: anota o andamento
  A->>API: POST /os/:id/observacoes
  API->>DB: INSERT observacoes
```

### Impacto no sistema

- **Escreve:** `ordens_servico`, `historico_transicoes`, `observacoes`. **Estado:** `APROVADA` → `EM_EXECUCAO` (RN03).
- **Impacto real:** só em `EM_EXECUCAO` o mecânico pode lançar peças (013) e concluir (014).
- **Quem depende desta:** [[013 - Registrar peças usadas]], [[014 - Concluir OS]].

## Referências

| Item | Valor |
|---|---|
| Fase | F6 — Aprovação e execução |
| Caso de uso | UC12 |
| Histórias | US13 |
| Requisitos | RF12 |
| Ator | Mecânico |
| Regras de negócio | RN01, RN03 |
| Tabelas | ordens_servico, observacoes, historico_transicoes |
| Especificação | [[Casos de uso]], [[Histórias de usuário]], [[Requisitos]], [[Modelo de dados]] |

## Critérios de aceitação

| # | Critério | Status |
|---|---|---|
| CA01 | Iniciar leva a OS de `APROVADA` para `EM_EXECUCAO` e registra a data/hora de início | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA02 | OS não aprovada não pode ser iniciada | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA03 | O mecânico anota observações do andamento | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA04 | Serviço extra descoberto vira observação (fluxo de novo orçamento FORA DO MVP até a decisão D3) | ❌ Descartado (fora do MVP) |
| CA05 | O mecânico pede um orçamento complementar (texto e itens); a OS continua `EM_EXECUCAO` e o atendente recebe aviso | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA06 | O atendente revisa itens e desconto do complemento (acima de 10% exige o gerente) e registra se o cliente aprovou ou recusou | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA07 | Só há um complemento pendente por OS; o mecânico vê a resposta na OS | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA08 | A resposta ao complemento também confere o total mostrado e fica ligada ao orçamento respondido | ✅ Concluído (testes automatizados, 2026-12-08) |

Legenda: 🔲 Pendente · 🔄 Em progresso · ✅ Concluído · ❌ Descartado. ⚠️ = fluxo deduzido, conferir com o documento oficial.

## API

| Método | Caminho (`/api/v1`) | Perfis | O que faz |
|---|---|---|---|
| POST | `/os/:id/execucao` | Mecânico | Inicia e leva a `EM_EXECUCAO` |
| POST | `/os/:id/observacoes` | Mecânico | Anota andamento |
| POST | `/os/:id/complementos` | Mecânico | Pede orçamento complementar |
| PUT | `/os/:id/complementos/:complementoId` | Atendente | Revisa itens e desconto |
| POST | `/os/:id/complementos/:complementoId/solicitacao-desconto` | Atendente | Pede autorização de desconto |
| POST | `/os/:id/complementos/:complementoId/resposta` | Atendente | Registra aprovação ou recusa |

Contrato completo em [[Endpoints]].

## Telas

- **T14 Lista e busca de OS** — `/os` (Atendente, Gerente, Mecânico (fila restrita))
- **T20 Execução e peças usadas** — `/os/:id/execucao` (Mecânico)

Catálogo completo em [[Mapa de telas]].

## Dependências

- [[011 - Registrar aprovação do cliente]]

## Tarefas

As tarefas desta feature ficam no [[CHECKLIST]], na seção da fase.

## Notas técnicas

UC12 inclui UC13 (`«include»`).
