---
tipo: prioridade
data: 2026-12-14
---

# Prioridades atuais

Editada à mão a cada sessão. Estado em [[CHECKLIST]]. Resumo do que já foi feito e como retomar: [[2026-10-30 - ZZ Resumo do dia e como retomar]].

## Atualização de 2026-12-14, F9 (leia primeiro)

Veja [[2026-12-14 - F9 acabamento, menos o aparelho e a publicação]]. **Próximo:** testar o APK no celular e publicar o web e a imagem ([[020 - Acabamento e entrega final]], CA01 e CA04). **Usuário:** pedir o push, conectar o celular, definir `CORS_ORIGINS` no Render, guardar a chave de assinatura e rotacionar as chaves do Supabase.

## Atualização de 2026-12-09, até a S14

Veja [[2026-12-09 - Até a S14 do ciclo ao faturamento]]. **013 a 017 e 019 concluídas.** **Próximo:** [[020 - Acabamento e entrega final]]. **Usuário:** pedir o push, rotacionar as chaves, testar no Android real e confirmar a decisão 010 e os pontos ⚠️.

## Atualização de 2026-12-08, até a S10

Veja [[2026-12-08 - F5 e F6 até a S10]]. **010, 011 e 012 concluídas.** **Próximo:** [[013 - Registrar peças utilizadas]]. Na 014, a OS não conclui com complemento pendente; na 015, o total soma os complementos aprovados. Confirmar as decisões 008 e 009 antes da S12.

## Atualização de 2026-12-08

Veja [[2026-12-08 - F5 abrir OS]]. **007, 008 e 009 concluídas** e provadas no app web. **Próximo:** [[010 - Autorizar desconto]]. Antes dela, confirmar a decisão [[007 - Autorização de desconto assíncrona pelo gerente]] (proposta).

## Atualização de 2026-12-01

Veja [[2026-12-01 - F4 catálogos e estoque]]. **F4 concluída** (005, 004 e 018), provada no app real e no banco, e o marco **M2** foi atingido. O banco do Supabase foi recriado pelo usuário (as chaves não mudaram). Roteiro e planilha da apresentação em [[Roteiro da apresentação F4]]; o deck ainda precisa ser republicado com os slides da F4.

**Para o usuário decidir (R3):** os seis pontos marcados com ⚠️ nas features 004, 005 e 018 (resumidos no devtrack), as quatro decisões da S3 (que travam a F5) e as propostas 007 a 010. Rotacionar a senha do banco e a chave `service_role`.

**Pendente de infraestrutura:** publicar a Edge Function de ping ([[016 - Edge Function para manter a API acordada]]). A migration já está aplicada e a rotina fica inerte até o segredo existir. Falta o usuário fazer `npx supabase login` (em `backend/`); depois o deploy e `npm run db:configurar-ping`. O APK da F4 foi enviado ao grupo "Trabalho semanal de Anthony" (confirmar no grupo que o arquivo chegou) e a API do Render já tem a F4.

**Próximo:** F5, começando pela [[007 - Abrir OS]], na S6 (07/12). Antes de implementar: ler a feature, os UCs e as decisões que ela cita.

## Atualização de 2026-11-10, noite (apresentação)

Apresentação única ao professor pronta (20 slides; Roberto só nos diagramas), com roteiro e PDFs em `~/Downloads/OficinaFácil/`; ver [[Linha do tempo de slides]]. Diagramas por semana refeitos no modelo do ToolRent. Quadro do Trello em Scrum e público. Próximo: F4 (005, 004, 018).

## Atualização de 2026-11-10, fim da tarde

Veja [[2026-11-10 - Diagramas por semana, prints e Trello]]. Prontos: diagramas S1 a S3 em `diagramas/` ([[00 - Índice de diagramas]]), deck de slides com prints reais, README e Trello revisados. **Para o usuário:** deixar o quadro do Trello público e renomeá-lo (o MCP não faz); decidir se quer glossário, DoD e DoR; mandar commitar. Ao fechar cada semana: nova pasta em `diagramas/`, prints e slide.

## Atualização de 2026-11-10, noite (deploy)

Veja [[2026-11-10 - Slides, artefatos, deploy no Render e APK]]. **A API está no ar** em https://oficina-facil.onrender.com ([[014 - Hospedagem da API no Render]]) e há um APK de debug apontando para ela. O que o usuário precisa fazer agora: **rotacionar a senha do banco e a chave `service_role`** (foram coladas no chat em 2026-11-10; atualizar `backend/.env` e o painel do Render), instalar o APK no celular e testar login, usuários, clientes e veículos. Slides e roteiro prontos (cada pessoa fala em dois slides); PDFs em `~/Downloads`.

## Atualização de 2026-11-10

Detalhes em [[2026-11-09 - Diagramas, S3 e design system]]. **F1, F2 e F3 concluídas.** 001 provada no app real (inclui a correção da renovação do token); S3 provada com o banco real; design system aplicado ([[013 - Design system da interface]]); refatoração de backend e app feita. Banco: `DATABASE_URL` usa o pooler IPv4.

Artefatos (design das telas, design system, slides) arquivados em `artefatos/`, índice em [[00 - Índice de artefatos]]; slides em [[Linha do tempo de slides]]. Ao fechar cada feature, acrescentar o slide dela ao deck de funcionalidades.

Próximos passos, na ordem:
1. **Usuário:** decidir os pontos de especificação deixados pela S3 (R3): rota de edição de veículo no Mapa de telas, transferir veículo com OS ativa, cadastrar ou transferir veículo para cliente inativo, reativar cliente e veículo. Antes de codar a F4.
2. **Usuário:** rotacionar a senha do banco e a chave anon coladas no chat em 30/10.
3. **F4 (S4 e S5):** features [[005 - Gerir serviços]], [[004 - Gerir peças]] e [[018 - Dar entrada no estoque]] (marco M2). As telas já estão desenhadas (T08 a T12) no design system.
4. Conferir no app real, com sessão, as telas de usuários, clientes e veículos já redesenhadas.
5. Regerar `entregas/` antes da próxima entrega ao professor (R6); a R26 do `CLAUDE.md` continua com o texto antigo até o usuário pedir a reescrita.
6. Confirmar as propostas de decisão 007 a 010 até a S5; a 003 até o fim da S9.

## Semana que vem (a partir de 02/11/2026): próximos passos

O usuário decidiu em 2026-10-30 que os próximos passos ficam para a semana que vem. Estado hoje: F1 concluída, feature 006 com os 6 CAs ✅, 001 com a API provada e o app por provar; Trello, README, PDFs e vault em dia; tudo enviado ao GitHub (a edição da R19 no `CLAUDE.md` e esta atualização ainda estão sem commit).

1. **Usuário:** rotacionar a senha do banco e a chave anon coladas no chat (única pendência da F1).
2. **Fechar a [[001 - Autenticar]]:** rodar o **app** (web) com a conta do gerente do seed (e-mail e senha em `backend/.env`) e marcar os CAs 01 a 03.
3. **Fechar a F2:** verificações que faltam nas features 001 e 006 (`flutter build web`, `flutter build apk --debug`, `scripts/smoke.sh`), marcar as tarefas no CHECKLIST e commitar a fase (R8).
4. **S3:** features [[002 - Gerir clientes]] e [[003 - Gerir veículos]]. Antes de codar: ler a feature, os UCs e as decisões que ela cita (R22 e seção 1 do `CLAUDE.md`).
5. **Antes de qualquer entrega ao professor:** regerar os PDFs de `entregas/` (R6) e atualizar o `gerar-vault.py`, que está defasado em `Endpoints`, `Rastreabilidade` e `Índice` (regenerar só em cópia, nunca no vault real com progresso).
6. **Opcionais:** criar as etiquetas do Trello pela interface; subir as versões das ações do CI (aviso de Node 20); enviar os PDFs ao grupo "Trabalho semanal de Anthony", se o usuário quiser.

Feito em 2026-10-30 e sem pendência: quadro do Trello montado e sincronizado (ver [[Quadro do Trello]]), CI passando, mensagens de planejamento enviadas aos grupos "documentos" e "Trabalho semanal de Anthony", PDFs enviados ao grupo "documentos".

## Semana atual: S1 (02/11 a 08/11), ver [[Roadmap]]

### Depende do usuário (bloqueia o fechamento da F1)
1. Rotacionar a senha do banco e a chave anon coladas no chat.
2. Para o CI e a produção: conferir se a `DATABASE_URL` é a string do pooler (a conexão direta é só IPv6).

Resolvido em 2026-10-30: a chave de serviço e as strings de conexão já estão no `.env`. **Não haverá projeto de teste** (a branch do Supabase é recurso pago): por decisão do usuário, os testes de integração rodam no projeto único enquanto ele não tiver dados reais; exceção à R19 autorizada no chat, e a regra pode precisar ser reescrita antes de haver dados reais.

### Meu trabalho, na ordem
1. ✅ Backend da feature [[006 - Gerir usuários]] (commit `ac54610`).
2. ✅ [[000 - Fundação técnica]] fechada em 2026-10-30: 26 testes de integração e o seed do gerente (criado pelo próprio Claude, com e-mail fictício e senha aleatória só no `backend/.env`). Os 14 CAs e as 12 tarefas estão ✅; a F1 está marcada no CHECKLIST.
2b. ✅ [[006 - Gerir usuários]] com os 6 CAs provados com conta real (22 verificações ponta a ponta). Falta só rodar o **app** com essa conta, que fecha também a [[001 - Autenticar]].
3. ✅ App da F2 feito (login, sessão, menu, T03 e T04), 216 testes. Falta só a prova com conta real.
4. ✅ **Trello:** quadro montado pelo MCP (ver [[Quadro do Trello]]).

## Em seguida
- S3: F3 ([[002 - Gerir clientes]] e [[003 - Gerir veículos]]).

## Decisões pendentes
- Confirmar as propostas 007 a 010 até a S5; **decidir a 003 até o fim da S9**; 005 e 011 conforme o professor pedir.
- Aprovar (ou não) anonimização LGPD, Plano de testes e Wireframes.
- `GET /avisos` para o Mecânico (Endpoints diz "Todos"; Mapa de telas T24 exclui o Mecânico). **Resolvido:** o usuário deixou a escolha comigo; Endpoints, feature 010 e gerador agora dizem `Atendente, Almoxarife, Gerente` (RF20), e o Mecânico recebe 403.
- Decidido: os nomes "Anthony" e "Roberto" **ficam** no vault.

## Outras pendências
- Teste no Android real (celular não detectado pelo `adb`).
- Visão Board do GitHub Projects (manual) e atualizar o quadro com as fases novas.
- `CLAUDE.md` (R19) reescrito em 2026-10-30, com a aprovação do usuário, para refletir o projeto Supabase único. A R10 ainda cita "projeto de teste" para o `prisma migrate reset`; como esse projeto não existe, o comando fica, na prática, proibido.
