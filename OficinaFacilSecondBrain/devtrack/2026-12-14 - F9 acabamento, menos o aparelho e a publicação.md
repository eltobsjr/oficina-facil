---
tipo: devtrack
data: 2026-12-14
resumo: CI verde, smoke com o ciclo completo, APK assinado, versão 1.0.0 publicada; faltam o teste no aparelho e o CORS no Render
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

## Publicação (no mesmo dia, a pedido do usuário)

- Push dos commits e da tag `v1.0.0`. CI verde nos dois jobs.
- Variáveis `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` e `API_URL` no repositório; GitHub Pages ligado; tag `v*` liberada no ambiente `github-pages`.
- Decisão 017 aceita.
- Conferido: web em https://eltobsjr.github.io/oficina-facil/ abre no login sem erro; imagem `v1.0.0` baixa sem autenticação; API no Render responde `1.0.0` com o banco ok.
- Conferido e **ainda quebrado:** o Render não devolve `access-control-allow-origin` para o endereço do web.

## Teste no Android real (parcial)

Aparelho Galaxy A36, APK de release, contas e dados fictícios criados pela API publicada.

- Conferidos sem problema de layout: login, Início do gerente (seis abas inteiras), lista de OS, detalhe e orçamento do atendente.
- Achado: a primeira confirmação do orçamento falhou com erro do servidor. Causa provável (inferida pelo tempo de resposta de 6,4 s; sem acesso ao log do Render): o limite padrão de 5 s das transações do Prisma, com a API em Ohio e o banco em São Paulo. Correção e teste de regressão feitos, **ainda sem commit nem deploy**.
- O teste parou quando o celular bloqueou. Os dados de prova continuam no banco até o fim do teste (`backend/.prova-tmp.mjs apagar`).

## Versão 1.0.1 (depois do teste no aparelho)

- No aparelho: orçamento, aprovação, execução, peça e conclusão funcionaram. Entrega e faturamento não foram conferidos em tela; estão nos testes automáticos e no `smoke.sh`.
- Corrigido o destino depois de concluir (teste de regressão em `014 CA05`) e o limite das transações.
- `relationJoins` (recurso em prévia do Prisma): ciclo local de 28 s para 15 s.
- Dados de prova apagados; o banco voltou a ter só o seed e os três perfis.

## CORS

O usuário definiu `CORS_ORIGINS` no Render; a API passou a liberar o endereço do web (conferido por `OPTIONS`).

## Pendências

- [ ] Instalar o APK 1.0.1 no celular (saiu do adb) e fechar o CA01 #tarefa
- Usuário: guardar cópia da chave de assinatura; rotacionar a senha do banco e a chave `service_role`.
- ⚠️ Com total zero, a entrega aceita nenhum pagamento (a confirmar).
