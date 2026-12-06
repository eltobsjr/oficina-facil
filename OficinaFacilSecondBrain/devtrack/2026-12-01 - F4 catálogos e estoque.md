---
tipo: devtrack
data: 2026-12-01
---

# 2026-12-01 — F4: serviços, peças e entrada no estoque (marco M2)

Continuação de [[2026-11-10 - Diagramas por semana, prints e Trello]]. A S4 passou sem entrega; esta semana (S5) entrega a **fase inteira**, o que fecha o marco M2 dentro do prazo (06/12).

## Feito

- **005 Gerir serviços** ([[005 - Gerir serviços]]): módulo `servicos` no backend (rotas, serviço, repositório, schemas) e telas T08 e T09 no app. Gerente cadastra, altera e inativa; atendente lista só os ativos.
- **004 Gerir peças** ([[004 - Gerir peças]]): módulo `pecas`, com busca, alerta de estoque baixo (`abaixoDoMinimo`, filtro e destaque em texto) e `PATCH` estrito que recusa `saldo`. Telas T10 e T11.
- **018 Dar entrada no estoque** ([[018 - Dar entrada no estoque]]): `POST /pecas/:id/entradas` (soma ao saldo e grava o razão na mesma transação) e `GET /pecas/:id/movimentacoes`. Tela T12 com o razão. No `index.ts` do módulo saíram também `baixarSaldo` e `estornarSaldo`, que rodam dentro da transação de quem chama (features 013 e 017) e têm teste de concorrência.
- **Componentes novos no app:** `CampoDinheiro` e formatação em centavos (`core/formatacao/dinheiro.dart`), `formatarDataHora`, e `EstadoVazio` com botão de saída (usado em "Cadastrar peça" quando a busca não acha nada, que cumpre o CA04 da 018).
- Não foi preciso migration: `servicos`, `pecas` e `movimentacoes_estoque` já estavam na migration inicial, com as restrições (`saldo >= 0`, valores positivos) e o gatilho de só inserção.
- Menu e atalhos: Serviços para o gerente, Peças para o almoxarife. Gerador de OpenAPI passou a importar os módulos novos (31 operações). `smoke.sh` ganhou verificações de serviços e peças.
- Diagramas da semana em `diagramas/S5/` (pacotes, classes, sequência de serviços e de entrada no estoque), indexados em [[00 - Índice de diagramas]]; `gerar-diagramas.py` conhece as páginas T08 a T12.
- Roteiro da apresentação em [[Roteiro da apresentação F4]] (12 slides, 14,5 minutos, três slides por pessoa; Roberto só nos diagramas) e planilha de planejamento em `~/Downloads/OficinaFácil/F4/` (fora do repositório). O quadro do Trello foi atualizado.

## Verificação (rodada nesta sessão)

| Parte | Resultado |
|---|---|
| Backend: lint, format, typecheck | sem problemas |
| Backend: testes | 240 passando; 42 de integração pulados sem banco |
| Integração com o banco real (`test/integracao/estoque.test.ts`) | 11 de 11 |
| `smoke.sh` contra a API local | 11 de 11 |
| App: format, analyze | sem problemas |
| App: testes | 391 passando |
| `flutter build web` e `flutter build apk --debug` | os dois compilaram (código de saída 0), depois da última alteração no app |

A integração de estoque cobre: unicidade de código, restrições do banco, entrada com razão, saldo igual à soma do razão, gatilho que barra `UPDATE` e `DELETE` no razão, saldo negativo recusado pelo banco, **12 baixas simultâneas numa peça de saldo 5 resultam em exatamente 5 baixas**, duas baixas disputando a última unidade com uma só vencedora, e o item de orçamento que mantém o valor quando o preço do serviço muda (CA03 da 005). As suítes de integração antigas (`cadastros`, `usuarios`, `banco`) **não** foram rodadas de novo nesta sessão.

## Prova no app real

O banco do Supabase foi recriado pelo usuário antes da sessão (as chaves não mudaram). Conferi o estado antes de testar (R19): só dados fictícios do seed e nenhum cliente, OS ou movimentação. Subi a API local, compilei o web e dirigi o Chrome com Playwright.

- **Gerente, serviços:** lista do seed com valor em reais, criar com `R$ 150,50` (gravado como 15050 centavos), alterar o preço, inativar. O aviso de código repetido e o de valor zero foram confirmados por captura de tela: a checagem por texto do meu script não lê o texto de erro de campo da árvore de acessibilidade, então esses dois pontos não estão na contagem automática.
- **Almoxarife, peças:** criei um almoxarife de prova pela API (e-mail fictício `@example.com`, senha aleatória, nunca impressa). Lista do seed, criar peça (saldo 0, "Estoque baixo"), editar vê o saldo sem campo de saldo, quantidade zero recusada, entrada de 10 unidades: saldo 10 e razão "Entrada +10". 7 de 7 verificações automáticas.
- **No banco:** saldo 10, soma do razão 10, custo 2500 centavos, nota e responsável gravados.
- Depois removi todos os dados de prova (serviços `E2E-*`, peças, movimentações, perfis e contas de prova). O banco voltou à contagem anterior: 4 serviços, 4 peças, nenhum movimento.
- Refiz as capturas para a apresentação com dados de demonstração limpos (serviço, peça e almoxarife fictícios, removidos depois); ficam em `~/Downloads/OficinaFácil/F4/`, fora do repositório.

## Defeitos achados e corrigidos

- Layout: o saldo no formulário de peça estourava 24 px em tela estreita (um `Row`); virou `Wrap`.
- Modelo: o alerta de estoque baixo listava peça **inativa**; passou a considerar só as ativas.
- Contrato: o gerador de OpenAPI não importava os módulos novos.
- Teste de integração: a primeira versão deixou resíduo (ordem das chaves estrangeiras na limpeza). Limpei à mão, depois de olhar o que sobrou, e corrigi a ordem.

## Pontos a confirmar com o usuário (R3, marcados com ⚠️ nas features)

1. `codigo` do serviço: está no Modelo de dados, mas não nos CAs da 005.
2. Não existe `GET /servicos/:id` em Endpoints; o app procura o serviço na lista.
3. Parâmetro `ativo` da lista (só gerente e almoxarife) e "atendente, mecânico veem só ativos".
4. "Abaixo do mínimo" é `saldo < mínimo`, só peças ativas.
5. Entrada em peça inativa devolve 409 `peca_inativa`.
6. Nota de origem obrigatória e custo inteiro em centavos, zero ou maior.

## Pendências

- Confirmar os seis pontos acima e as propostas de decisão 007 a 010 (prazo S5 para o estoque).
- Rotacionar a senha do banco e a chave `service_role` coladas no chat em 2026-11-10 (as chaves seguem iguais depois da recriação do projeto).
- As quatro decisões da S3 (rota de edição de veículo, transferir com OS ativa, veículo de cliente inativo, reativar) travam a F5.
- Acrescentar os slides da F4 ao deck de funcionalidades ([[Linha do tempo de slides]]) e republicar; o roteiro já está pronto.
- Android real: o APK foi só compilado, não instalado.
- Texto de erro de campo parece não aparecer na árvore de acessibilidade do web (conferir com leitor de tela; R26 pede rótulos semânticos).
- Cosmético: no campo de valor vazio e sem foco, o `0,00` de dica aparece deslocado (o `R$` só surge com conteúdo). Aparece nas capturas da entrada no estoque.
- Próxima fase: F5 (007, 008, 009, 010), prevista para a S6.

## Depois do fechamento da F4: APK e manter a API acordada

- **Push** dos 2 commits da F4 (a pedido do usuário), o Render redeployou e passou a responder 401 em `/servicos` e `/pecas` (antes 404). APK de debug da F4 gerado apontando para o Render (arquivo de configuração temporário, `mobile/env.json` intacto) e enviado ao grupo "Trabalho semanal de Anthony" junto com o resumo da semana. O envio do arquivo deu timeout de 10 s no cliente; no grupo apareceu um documento logo depois, sem confirmação do nome. Não instalei no celular: o `adb` não vê aparelho.
- **Edge Function de ping** ([[016 - Edge Function para manter a API acordada]]): exceção à stack aberta pelo usuário só para este pedido. Escrita a função, a migration (aplicada no banco, com a verificação de que o job existe, `anon` não executa e sem segredo nada acontece), o script `db:configurar-ping` e 4 testes (630+ no total). **Falta publicar a função** (login da CLI do Supabase é do usuário) e rodar `npm run db:configurar-ping`.
- A decisão 016 não reabre a [[006 - Backend em Node e TypeScript]]: é uma exceção só de infraestrutura (ping), e o ponteiro foi acrescentado na [[Arquitetura]].
- **Incidente sem dano:** o usuário colou a migration no SQL Editor do Supabase por engano, depois de ela já estar aplicada. Conferi o banco: um só job `manter-api-acordada` (a cada 10 minutos, ativo), `anon` e `authenticated` sem permissão para a função, segredo ainda ausente e schema em dia. A migration é idempotente (`IF NOT EXISTS`, `OR REPLACE` e agendamento por nome), por isso rodar de novo é seguro.
- Verificação do backend com a rotina de ping: lint, formato e typecheck sem problemas; 244 testes passando e 42 de integração pulados sem banco.
- Arquivos novos: `backend/supabase/` (config e função), `backend/prisma/migrations/20261201120000_manter_api_acordada/`, `backend/prisma/configurar-ping.ts` (script `db:configurar-ping`) e `backend/test/manutencao/`. **Sem commit:** não é fim de feature e o usuário não pediu.
- Pendência nova: o endereço da função só existe no `.env` e no Vault; nada dele vai ao repositório (R30). Ao migrar para plano pago, remover a função e o job.

