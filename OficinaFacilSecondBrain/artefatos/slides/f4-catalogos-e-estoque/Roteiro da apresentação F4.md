---
tipo: nota
data: 2026-12-01
---

# Roteiro da apresentação F4

Roteiro para apresentar a **fase 4** (serviços, peças e entrada no estoque, marco M2) ao professor, cerca de 14 minutos e 12 slides. Fonte única: esta nota; a planilha `Planejamento da apresentação F4.xlsx` e as capturas de tela ficam em `~/Downloads/OficinaFácil/F4/` (fora do repositório) e saem das mesmas informações. O deck ainda **não** foi republicado com estes slides: ver [[Linha do tempo de slides]]. Contexto da fase em [[2026-12-01 - F4 catálogos e estoque]] e diagramas em [[00 - Índice de diagramas]] (pasta `S5`).

## Quem fala

| Pessoa | Slides | Tempo |
|---|---|---|
| Elto | 1, 2, 12 | 3 min 30 s |
| Evillyn | 3, 4, 5 | 3 min 45 s |
| Pedro | 6, 7, 8 | 3 min 45 s |
| Roberto | 9, 10, 11 | 3 min 30 s |

O Roberto cuida só da parte de diagramas (slides 9, 10 e 11), como na apresentação anterior. Cada pessoa fala em três slides.

## Sequência dos slides

| # | Slide | Quem | Tempo | O que mostrar | Evidência |
|---|---|---|---|---|---|
| 1 | Onde estamos | Elto | 60 s | Linha do tempo com a semana 5 marcada; fase 4 concluída; marco M2; peso 107 de 254 | Linha do tempo do deck (slide 3 da apresentação anterior), atualizada |
| 2 | O que a fase 4 entrega | Elto | 60 s | Três funcionalidades, quem usa cada uma e as cinco telas novas | Tabela: serviços (gerente), peças (almoxarife), entrada no estoque (almoxarife) |
| 3 | Serviços na tela | Evillyn | 75 s | Lista de serviços e o formulário; o aviso de código repetido | 01-servicos-lista.png, 02-servico-novo.png, 03-servico-codigo-repetido.png |
| 4 | Peças e alerta de estoque | Evillyn | 75 s | Lista de peças com "Estoque baixo"; o formulário sem campo de saldo | 04-pecas-lista-estoque-baixo.png, 05-peca-nova.png |
| 5 | Entrada no estoque | Evillyn | 75 s | Tela de entrada com o histórico de movimentações | 06-entrada-estoque.png, 07-entrada-quantidade-zero.png |
| 6 | O estoque sempre certo | Pedro | 90 s | As regras que protegem o saldo e o teste de baixas simultâneas | Resultado do teste: 12 baixas ao mesmo tempo, 5 passam, saldo 0 |
| 7 | Provado no app e no banco de verdade | Pedro | 75 s | O roteiro do teste no navegador e o que foi conferido no banco | Tabela de verificações (aba "Verificações" da planilha) |
| 8 | Números e qualidade | Pedro | 60 s | Testes e verificações antes de entregar | Quadro com 391 testes no app, 240 no backend e a lista de verificações |
| 9 | Diagrama de pacotes | Roberto | 60 s | Pacotes de serviços e peças; baixa e estorno na porta do módulo de peças | diagramas/S5/Pacotes.md |
| 10 | Sequência: entrada no estoque | Roberto | 75 s | Passos da entrada, com o caminho de erro e a transação | diagramas/S5/Sequência entrada no estoque.md |
| 11 | Sequência de serviços e classes de peças | Roberto | 75 s | Cadastro de serviço com o caminho do código repetido; classes do app | diagramas/S5/Sequência serviços.md, diagramas/S5/Classes.md |
| 12 | Próximos passos e decisões | Elto | 90 s | Fase 5 e o que precisa ser decidido antes | Lista de decisões pendentes |

## Fala por slide

### 1. Onde estamos (Elto)

ELTO (cerca de 1 min). Esta é a semana 5 de 15. Na semana passada não tivemos uma entrega, e esta semana entregamos a fase 4 inteira, que fecha o marco M2: os cadastros e o estoque estão completos. Já concluímos 4 das 9 fases, 107 dos 254 pontos de peso, cerca de 42%, e seguimos dentro do cronograma. A próxima fase é abrir a ordem de serviço.

### 2. O que a fase 4 entrega (Elto)

ELTO (cerca de 1 min). A fase 4 tem três funcionalidades. Serviços, que o gerente mantém: o que a oficina faz e quanto cobra pela mão de obra. Peças, que o almoxarife mantém: o catálogo com o preço e o aviso de estoque baixo. E a entrada no estoque, em que o almoxarife registra a chegada de peças. São cinco telas novas. Duas regras valem para tudo: dinheiro é sempre guardado em centavos, para não ter erro de arredondamento, e o saldo de uma peça nunca é digitado, só muda quando entra ou sai peça.

### 3. Serviços na tela (Evillyn)

EVILLYN (cerca de 1 min 15 s). Aqui o gerente cuida dos serviços. Cada serviço tem código, descrição, valor da mão de obra e tempo estimado. Se o gerente tenta cadastrar um valor zero, a tela recusa, e a API recusa também, porque o app nunca é a única barreira. Se o código já existe, o app avisa qual serviço já usa aquele código. Alterar o preço não muda orçamentos que já foram montados, e um serviço inativado deixa de aparecer nos orçamentos novos. O atendente, que monta orçamentos, enxerga só os serviços ativos.

### 4. Peças e alerta de estoque (Evillyn)

EVILLYN (cerca de 1 min 15 s). O almoxarife cadastra as peças com código, descrição, preço e estoque mínimo. A peça nasce com saldo zero e não existe nenhum campo para editar o saldo. Na lista, a peça abaixo do mínimo aparece com o aviso escrito "Estoque baixo", não só pela cor, e há um filtro para ver só essas. Se a busca não encontra a peça, a tela oferece o botão para cadastrá-la.

### 5. Entrada no estoque (Evillyn)

EVILLYN (cerca de 1 min 15 s). Quando chegam peças, o almoxarife informa a quantidade, o custo de cada unidade e a nota de origem. O saldo sobe e a tela mostra o histórico: a data, a quantidade, o custo e a nota. Quantidade zero ou negativa é recusada. Cada entrada fica registrada com a data e quem fez, e esse histórico nunca pode ser alterado nem apagado.

### 6. O estoque sempre certo (Pedro)

PEDRO (cerca de 1 min 30 s). A regra mais delicada é o estoque. O saldo só muda quando há uma movimentação, e cada movimentação fica num histórico que o banco não deixa alterar nem apagar. O banco também impede saldo negativo. Para a baixa, que será usada quando a peça for lançada na ordem de serviço, a conta é feita numa única operação do banco, que só baixa se houver saldo. Testamos o pior caso: 12 baixas ao mesmo tempo numa peça com 5 unidades. Passaram exatamente 5, o saldo terminou em zero e bateu com o histórico.

### 7. Provado no app e no banco de verdade (Pedro)

PEDRO (cerca de 1 min 15 s). Nesta fase só fechamos uma funcionalidade depois de provar no app de verdade. Rodamos a API e o app no navegador, com o banco real, e passamos pelo fluxo: criar serviço, criar peça, dar entrada de 10 unidades. Depois conferimos no banco: saldo 10, histórico somando 10, custo de 25 reais gravado como 2500 centavos. A prova achou dois defeitos, que corrigimos: um campo que estourava em tela estreita e o alerta de estoque baixo que contava peça inativa. Ao final, removemos todos os dados de teste.

### 8. Números e qualidade (Pedro)

PEDRO (cerca de 1 min). Hoje são 631 testes automáticos: 391 no aplicativo e 240 no backend, fora os testes que rodam contra o banco de verdade, como o das baixas simultâneas. Antes de entregar rodamos o formato do código, a análise, os testes e a compilação para web e para Android. Toda regra de negócio fica no backend, e o aplicativo só ajuda a pessoa a preencher.

### 9. Diagrama de pacotes (Roberto)

ROBERTO (cerca de 1 min). Semana 5, pacotes. No backend, serviços e peças são dois módulos separados e um não usa o outro. Cada módulo só é acessado pela sua porta de entrada. O módulo de peças já deixa prontas as funções de baixar e estornar saldo, que a ordem de serviço vai usar. Elas rodam dentro da operação de quem chama, para a baixa do estoque e o lançamento na ordem acontecerem juntos. O quadro cinza é a ordem de serviço, que ainda não existe.

### 10. Sequência: entrada no estoque (Roberto)

ROBERTO (cerca de 1 min 15 s). Este é o cenário da entrada no estoque. O almoxarife informa os dados na tela, que chama a API. O serviço confere se a peça existe e está ativa. Se não, devolve erro. Se sim, numa única transação, soma ao saldo e grava a linha do histórico. As duas coisas acontecem juntas ou nenhuma acontece. Por isso o saldo é sempre igual à soma do histórico.

### 11. Sequência de serviços e classes de peças (Roberto)

ROBERTO (cerca de 1 min 15 s). À esquerda, o cadastro de serviço: a tela confere o valor, a API valida de novo e o banco garante que o código é único; se o código já existe, o aviso aparece no campo. À direita, as classes do aplicativo para peças. Repare que os dados do formulário de peça não têm o campo saldo: o aplicativo não tem como tentar editá-lo. O saldo só chega pronto, dentro da peça. Todo valor em dinheiro é um número inteiro, em centavos.

### 12. Próximos passos e decisões (Elto)

ELTO (cerca de 1 min 30 s). A próxima fase é abrir, diagnosticar e orçar a ordem de serviço, e começa pela abertura da ordem. Antes dela precisamos de decisões: as quatro que ficaram da semana 3, sobre editar veículo, transferir veículo com ordem aberta, veículo de cliente inativo e reativar cadastro; e seis pontos desta fase que deduzimos e queremos confirmar, como o código do serviço, o que acontece ao dar entrada numa peça inativa e se a nota de origem é obrigatória. Falta também testar no Android de verdade e republicar a apresentação com estes slides.

## Demonstração ao vivo (opcional, 3 minutos)

Para quem quiser mostrar o app em vez das capturas: API local ou a do Render, app no navegador.

1. Entrar como gerente, abrir **Serviços**, cadastrar um serviço com valor zero (recusado) e depois com valor certo.
2. Tentar cadastrar o código `SRV-001` de novo: o aviso mostra qual serviço já o usa.
3. Sair e entrar como almoxarife, abrir **Peças**, filtrar "Estoque baixo".
4. Cadastrar uma peça nova (saldo 0) e abrir **Dar entrada no estoque**: quantidade 0 é recusada; quantidade 10 sobe o saldo e aparece no histórico.

Usar só contas e dados fictícios. Se for usar o banco real, conferir antes o estado dele e apagar o que for criado (regra R19).

## Se o professor perguntar

- **Por que o saldo não pode ser editado?** Para o saldo sempre bater com o histórico; quem mexe no estoque deixa rastro com data e responsável.
- **E se duas pessoas baixarem a mesma peça ao mesmo tempo?** A baixa só acontece se houver saldo, numa única operação do banco; testamos 12 ao mesmo tempo numa peça com 5 e passaram exatamente 5.
- **Por que dinheiro em centavos?** Número inteiro não tem erro de arredondamento; a tela é que mostra em reais.
- **O que ainda falta?** Baixar peça de verdade só acontece quando a ordem de serviço existir (fase 6); as funções já estão prontas e testadas.
- **Isso roda no celular?** O mesmo código roda na web e no Android; o APK de debug compila, e o teste no aparelho real é um dos próximos passos.
