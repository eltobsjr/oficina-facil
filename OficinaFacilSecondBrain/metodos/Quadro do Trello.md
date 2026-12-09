---
tipo: nota
data: 2026-10-30
---

# Quadro do Trello

Quadro (público): https://trello.com/b/M2YYMwOu/kanban-quadro-modelo

O quadro espelha o vault: nada é inventado nele. A especificação completa está em `metodos/trello-quadro.json`, gerada por `metodos/gerar-trello.py` a partir de `features/`, do [[CHECKLIST]] e do [[Roadmap]].

## Estrutura

| Lista | O que tem |
|---|---|
| 📖 Leia primeiro | Cartão-guia: como ler o quadro, DoR, DoD e o peso |
| 🎯 Sprint Backlog (semana) | As histórias da sprint da semana, que cumprem a DoR |
| 🔄 Em andamento (máx. 2) | O que está sendo feito agora |
| ⛔ Impedimentos | O que só o dono do projeto destrava |
| 📋 Product Backlog (por prioridade) | As demais histórias, uma por cartão, com a semana e o `[Peso N]` no título |
| ❓ Decisões | Perguntas que precisam de resposta antes de certas features |
| 🏁 Marcos e folga | M1 a M5 e a semana 9 de folga |
| ✅ Concluído (cumpre a DoD) | O que já foi entregue |

Regras do quadro (Scrum e Kanban): [[Scrum e Kanban no projeto]] e decisão [[015 - Scrum e Kanban no projeto]]. Cada cartão de feature tem a descrição com os critérios de aceitação e o status de cada um, o caminho da especificação no repositório e um checklist "Tarefas" com as 9 tarefas padrão (ou as da fundação). Etiquetas por fase (F1 a F9), por área (Backend, App, Documentação) e as especiais Marco, Decisão e "Bloqueado pelo usuário".

## Como ligar o Trello ao Claude Code

O Trello oferece um servidor MCP oficial. Num terminal (ou no prompt com `!` na frente):

```bash
claude mcp add --transport http trello https://mcp.trello.com/v1
```

Depois, dentro do Claude Code, `/mcp`, escolher o Trello e autorizar no navegador. Se as ferramentas do Trello não aparecerem na mesma sessão, reiniciar o Claude Code. A autorização é feita pelo usuário; nenhuma chave vai para o repositório.

## Como manter o quadro atualizado

1. Ao fechar uma feature ou uma semana: atualizar o CHECKLIST e os critérios no vault (fonte única).
2. Regerar a especificação: `python3 OficinaFacilSecondBrain/metodos/gerar-trello.py`.
3. Mover os cartões entre as listas e marcar os itens dos checklists pelo MCP do Trello.

O Trello é uma **vista** do vault; em caso de divergência, vale o vault.

## Estado

- 2026-10-30: especificação gerada (6 listas, 58 cartões, 16 etiquetas).
- 2026-10-30: quadro montado pelo MCP a partir do JSON, reaproveitando as listas do modelo do Trello: 6 listas renomeadas, 58 cartões (descrição e vencimento; 19 de Concluído marcados como feitos) e 21 checklists "Tarefas" (itens feitos já marcados nas features 000, 001 e 006).
- Limites do MCP do Trello, que fazem o quadro divergir do JSON:
  - Não cria nem renomeia **etiquetas**: as 16 etiquetas não existem. Cada cartão traz a linha "Etiquetas: ..." no início da descrição; as 6 etiquetas coloridas sem nome do modelo continuam sem uso.
  - O **Planejador** exige plano pago do workspace (`Organization entitlement required`): nenhum evento foi criado. Os vencimentos dos cartões cobrem o cronograma.
  - O **arquivamento** de cartões do modelo foi parcialmente bloqueado pelo classificador de permissões do Claude Code; depois de o usuário liberar pelo `/permissions`, os 3 que sobraram ("Backlog", "Elaboração e pesquisa" e "Revisão de código") foram arquivados. Não há mais cartões de exemplo do modelo no quadro.
- 2026-10-30 (reorganização para leitura): criada a coluna "📖 Leia primeiro" com o cartão-guia; colunas em ordem de fluxo (Em andamento, Bloqueado, Próximas, Decisões, Marcos, Concluído); arquivados 10 cartões de exemplo do modelo e a lista "Concluído 🎉" do modelo; arquivado o cartão "Pedir o push para o GitHub", porque o push e o CI já foram feitos (removido também do `gerar-trello.py`).
- 2026-10-30 (fechamento da F1): cartão da feature 000 movido para Concluído e marcado como feito, com checklist completo; cartão da 006 com os 6 CAs ✅; os 3 cartões de bloqueio (projeto de teste, chave de serviço e strings de conexão) renomeados e movidos para Concluído. O JSON ficou com **57 cartões** (23 Concluído, 2 Em andamento, 3 Bloqueado, 5 Decisões, 18 Próximas, 6 Marcos); o quadro tem 58 porque o cartão-guia "Como ler este quadro" só existe no Trello. O cartão da 001 não mudou (CAs 1 a 3 seguem 🔄 até rodar o app com conta real).
- 2026-11-10 (fechamento da F2 e da F3): cartões 001, 006, 002 e 003 com a descrição dos critérios ✅, checklists completos, movidos para Concluído e marcados como feitos; marco M1 em Concluído. Criados 6 cartões "Semana 2 · ..." em Concluído (S3 no backend e no app, design system e telas, rebranding, refatoração, correção do CA03, diagramas e página de andamento, Supabase restaurado) e o cartão "Decidir os 4 pontos deixados pela S3" em Decisões, com vencimento em 2026-11-16. O cartão-guia agora diz onde estamos. A lista "Em andamento" ficou vazia de propósito. O quadro tem o nome do modelo ("Kanban Quadro Modelo"). O `trello-quadro.json` não foi regerado: os cartões novos existem só no Trello.

- 2026-11-10 (noite): API publicada no Render ([[014 - Hospedagem da API no Render]]) e APK de debug gerado. O cartão de hospedagem do backend, se existir no quadro, pode ir para Concluído; o quadro não foi alterado nesta etapa.
- 2026-11-10 (Scrum): listas reorganizadas como Product Backlog, Sprint Backlog, Em andamento (máx. 2), Impedimentos e Concluído; cartões de história reescritos no formato "Como… quero… para…" com critérios e `[Peso N]` no título (o MCP não cria etiquetas); criados os cartões de 002 e 003, que faltavam. O quadro ficou **público** em 2026-11-10 (mudado pela equipe no Trello; confirmado pelo MCP). O `trello-quadro.json` e o `gerar-trello.py` ainda refletem a estrutura antiga.
- 2026-12-01 (fechamento da F4): os cartões das histórias 004, 005 e 019 (feature 018) e o marco M2 foram para Concluído e marcados como feitos, com os critérios em ✅ e os 27 itens dos checklists "Tarefas" marcados. Criados dois cartões "Semana 5" em Concluído (prova da F4 e diagramas, roteiro e planilha) e o cartão "Confirmar 6 pontos deduzidos da F4" em Decisões. A lista do sprint foi renomeada para S6 (07/12 a 13/12) e ficou vazia de propósito: a história 007 não cumpre a DoR enquanto as quatro decisões da S3 estiverem abertas. O cartão-guia diz onde estamos (fases 1 a 4, 107 de 254). O `trello-quadro.json` não foi regerado.
- 2026-12-01 (Edge Function de ping): criado o cartão "Publicar a Edge Function que mantém o Render acordado" em Impedimentos, bloqueado pelo login da CLI do Supabase, que é do usuário (decisão [[016 - Edge Function para manter a API acordada]]).

- 2026-12-08 (S6 a S10): cartões 007 a 012, marco M3, a folga S9 e as decisões da S3 e 003 movidos para Concluído e marcados como feitos; critérios das seis histórias e cartão-guia atualizados. A lista do sprint segue com o nome da S6 (renomear é manual) e o `trello-quadro.json` não foi regerado.
- 2026-12-09 (S11 a S14): cartões das features 013 a 017 e 019 e o marco M4 movidos para Concluído e marcados como feitos. Descrições dos seis cartões e cartão-guia atualizados; os checklists "Tarefas" seguem desmarcados.
