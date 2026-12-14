---
tipo: nota
data: 2026-12-14
---

# Changelog

Formato [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Detalhe de cada sessão em `devtrack/`.

## 1.0.1 — 2026-12-14

### Corrigido
- Na API publicada, salvar o orçamento podia falhar com "O servidor teve um problema": as transações ganharam mais tempo que os 5 s padrão.
- Ao concluir o serviço, o mecânico caía em "Não encontramos o que você procura"; agora volta para a fila.

### Alterado
- A API faz uma consulta por operação em vez de uma por relação (`relationJoins`): o ciclo completo de uma OS caiu de 28 s para 15 s na medição local.

## 1.0.0 — 2026-12-14

Primeira versão com o ciclo completo da ordem de serviço.

### Adicionado
- Login com menu por perfil e gestão de usuários.
- Clientes, veículos, serviços e peças, com entrada no estoque.
- Ciclo da OS: abertura, diagnóstico, orçamento, desconto autorizado pelo gerente, aprovação do cliente, execução com peças e complemento, conclusão, entrega com pagamento e cancelamento.
- Consulta de OS com filtros, histórico, faturamento e avisos dentro do app.
- APK de release com assinatura própria.
- Teste ponta a ponta de uma OS de `ABERTA` a `ENTREGUE` no `smoke.sh`.
- Testes de layout de todas as telas em celular pequeno, celular com fonte ampliada e monitor.

### Corrigido
- Em celular estreito, o atalho "Descontos" do Início quebrava no meio da palavra.
- Na barra de abas do gerente, "Descontos" e "Faturamento" saíam cortados.
- O CI do app falhava por usar a versão mais recente do Flutter; agora usa a 3.44.3.
