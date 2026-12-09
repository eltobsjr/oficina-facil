---
tipo: devtrack
data: 2026-12-09
resumo: 013 a 017 e 019 concluídas e provadas no app web; falta a 020 (S15), o push e o que depende do usuário
commits: [b06e8f9, 69daf08, e2e1bbd]
---

# 2026-12-09 — Até a S14: peças, fim do ciclo, consulta e faturamento

Continuação de [[2026-12-08 - F5 e F6 até a S10]].

## Decisões do usuário

- Peça fora do orçamento aprovado, ou acima da quantidade, é bloqueada.
- Concluir com peça aprovada sem lançamento: avisar e permitir.
- Qualquer mecânico lança, remove e conclui; fica registrado quem fez.
- Decisões [[008 - Estoque no cancelamento da OS]] e [[009 - Regras de pagamento]] confirmadas.
- Faturamento detalhado por forma, mecânico, serviço e lista de OS.
- O período da busca de OS vale para a data de abertura.

## Feito

- [[013 - Registrar peças utilizadas]], [[014 - Concluir OS]], [[015 - Entregar e registrar pagamento]], [[017 - Cancelar OS]], [[016 - Consultar OS]] e [[019 - Ver faturamento]].
- Corrigido erro da 012: o horário de início da execução não era gravado (teste de regressão na integração).
- Corrigido desvio do UC16: o mecânico não busca por cliente nem por período (teste de regressão no app e no backend).
- Diagramas de `diagramas/S11/`, `S12/` e `S14/`.

## Verificação

| Parte | Resultado |
|---|---|
| App: format, analyze, testes, build web e APK debug | sem problemas; 437 testes |
| Backend: lint, format, typecheck, testes | sem problemas; 328 passando |
| Integração no banco de desenvolvimento | 31 passando |
| App web real | peça lançada, entrega paga, faturamento, cancelamento e busca; dados de prova apagados |
| `scripts/smoke.sh` | 14/14 (sondagem de RLS ignorada por falta das variáveis) |

## Revisão da documentação

- `/faturamento` faltava no `openapi.json`: o gerador não importava o módulo (corrigido, com teste).
- UC11/FA2 e UC12/FA1 ainda diziam "fora do MVP"; agora descrevem o que a decisão [[003 - Ajuste do orçamento e serviço extra]] definiu.
- Status das features 002 e 003, nomes de módulos na [[Arquitetura]] e pastas do app em [[Diagramas]].
- Diagramas de pacotes e de classes das semanas 11, 12 e 14.

## A confirmar ⚠️

- Com total zero (desconto integral), a entrega aceita nenhum pagamento.

## Pendências

- [ ] 020: acabamento e entrega final (S15) #tarefa
- [ ] Teste no Android real #tarefa
- Push: não feito (depende de pedido). A API publicada está atrás do banco.
- Usuário: rotacionar a senha do banco e a chave `service_role`; login da CLI do Supabase para a função de ping.
