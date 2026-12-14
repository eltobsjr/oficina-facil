---
tipo: devtrack
data: 2026-12-14
resumo: CI corrigido, smoke com o ciclo completo, layout ajustado, APK assinado e versão 1.0.0; faltam o teste no aparelho e a publicação
---

# 2026-12-14 — F9: acabamento, menos o aparelho e a publicação

Continuação de [[2026-12-09 - Até a S14 do ciclo ao faturamento]].

## Feito

- CI: o job do app falhava porque usava o Flutter estável mais recente; fixado em 3.44.3. Só vale depois do push.
- `smoke.sh` percorre uma OS de `ABERTA` a `ENTREGUE` (`backend/scripts/ciclo-da-os.ts`) e apaga o que cria.
- Teste de layout de todas as rotas, nos quatro perfis, em 320 px, 384 px, fonte a 130% e monitor.
- Corrigidos, com teste de regressão: atalho "Descontos" quebrado e rótulos cortados na barra de abas em celular estreito.
- Assinatura de release própria, com a chave fora do repositório ([[Rodar o projeto]]).
- Workflow de publicação do web e da imagem ([[017 - Publicação do web e da imagem pelo GitHub]], proposta).
- Versão 1.0.0, [[CHANGELOG]] e PDFs regerados.
- `backend/` estava sem `node_modules`; reinstalado pelo lockfile.

## Verificação

| Parte | Resultado |
|---|---|
| App: format, analyze, testes, build web, APK debug e release | sem problemas; 889 testes |
| Backend: lint, format, typecheck, testes | sem problemas; 328 passando, 48 ignorados (integração) |
| `scripts/smoke.sh` com a API local | 20/20; contagens do banco iguais antes e depois |
| Imagem Docker local | `/health` ok e 401 sem token |

## Pendências

- [ ] Testar o APK de release no Android real; o celular saiu do adb durante a sessão #tarefa
- [ ] Publicar o web e a imagem: push da tag, variáveis do repositório, Pages e `CORS_ORIGINS` no Render #tarefa
- Usuário: guardar cópia da chave de assinatura; rotacionar a senha do banco e a chave `service_role`.
- ⚠️ Com total zero, a entrega aceita nenhum pagamento (a confirmar).
