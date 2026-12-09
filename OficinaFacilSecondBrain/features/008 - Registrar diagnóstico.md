---
tipo: feature
data: 2026-10-30
status: concluida
fase: F5
uc: "UC08"
us: "US08"
rf: "RF08"
---

# 008 — Registrar diagnóstico

## Objetivo

Entregar **UC08 — Registrar diagnóstico** para o ator **Mecânico**. Fluxo completo (principal, alternativos e exceções) em [[Casos de uso]], seção UC08.

## Diagrama

Esboço do comportamento (diagrama de sequência), antes de codar. Tudo vem de [[Casos de uso]], [[Modelo de dados]] e [[Endpoints]]; o que é ⚠️ continua a confirmar.

```mermaid
sequenceDiagram
  actor U as Mecânico
  participant A as App Flutter
  participant API as API Express
  participant DB as Postgres (RLS)
  U->>A: diagnóstico, serviços e peças que julga necessários
  A->>API: POST /os/:id/diagnostico
  API->>API: valida: texto obrigatório (422)
  API->>DB: OS está em ABERTA?
  alt outro estado
    API-->>A: 409 com o estado atual
  else (transação)
    API->>DB: INSERT diagnosticos
    API->>DB: UPDATE ordens_servico: DIAGNOSTICADA e mecânico
    API->>DB: INSERT historico_transicoes
    API-->>A: 200
  end
  opt rascunho ⚠️
    A->>API: PUT /os/:id/diagnostico/rascunho
    API->>DB: grava com finalizado = false, estado não muda
  end
```

### Impacto no sistema

- **Escreve:** `diagnosticos`, `ordens_servico`, `historico_transicoes`. **Estado:** `ABERTA` → `DIAGNOSTICADA`.
- **Impacto real:** associa o mecânico responsável à OS e libera o orçamento (009).
- **Cuidado:** o rascunho é fluxo deduzido (⚠️).
- **Quem depende desta:** [[009 - Montar orçamento]].

## Referências

| Item | Valor |
|---|---|
| Fase | F5 — Abrir, diagnosticar e orçar |
| Caso de uso | UC08 |
| Histórias | US08 |
| Requisitos | RF08 |
| Ator | Mecânico |
| Regras de negócio | RN01 |
| Tabelas | diagnosticos, itens_diagnostico, ordens_servico, historico_transicoes |
| Especificação | [[Casos de uso]], [[Histórias de usuário]], [[Requisitos]], [[Modelo de dados]] |

## Critérios de aceitação

| # | Critério | Status |
|---|---|---|
| CA01 | Salvar o diagnóstico leva a OS de `ABERTA` para `DIAGNOSTICADA` e associa o mecânico | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA02 | OS fora de `ABERTA` não aceita diagnóstico e mostra o estado atual | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA03 | Diagnóstico vazio é recusado | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA04 | Salvar rascunho sem mudar o estado da OS ⚠️ | ✅ Concluído (testes automatizados, 2026-12-08) |
| CA05 | Além do texto, o mecânico pode listar os serviços e peças necessários, com quantidade; o atendente pode levá-los para o orçamento | ✅ Concluído (testes automatizados e integração, 2026-12-08) |

Legenda: 🔲 Pendente · 🔄 Em progresso · ✅ Concluído · ❌ Descartado. ⚠️ = fluxo deduzido, conferir com o documento oficial.

## API

| Método | Caminho (`/api/v1`) | Perfis | O que faz |
|---|---|---|---|
| POST | `/os/:id/diagnostico` | Mecânico | Registra e leva a `DIAGNOSTICADA` |
| PUT | `/os/:id/diagnostico/rascunho` | Mecânico | Guarda rascunho (`finalizado = false`) |

Contrato completo em [[Endpoints]].

## Telas

- **T14 Lista e busca de OS** — `/os` (Atendente, Gerente, Mecânico (fila restrita))
- **T16 Diagnóstico** — `/os/:id/diagnostico` (Mecânico)

Catálogo completo em [[Mapa de telas]].

## Dependências

- [[007 - Abrir OS]]

## Tarefas

As tarefas desta feature ficam no [[CHECKLIST]], na seção da fase.

## Notas de implementação

Decisões do usuário em 2026-12-08: o diagnóstico tem texto (obrigatório) e lista de itens (opcional); depois de diagnosticada, a OS sai da fila do mecânico; o preço do item do orçamento é o de quando ele entrou.

- ⚠️ No orçamento ainda vazio, o botão "Usar itens do diagnóstico" copia a lista, com o preço atual do catálogo.
- ⚠️ O rascunho só é aceito com a OS `ABERTA` e só o mecânico o vê; os outros perfis veem o diagnóstico finalizado.
- Registrado o diagnóstico, a OS sai da fila do mecânico (`DIAGNOSTICADA` não está na fila).
- As mudanças de estado passam por `backend/src/modules/os/transicoes.ts`, com a OS travada na transação.
