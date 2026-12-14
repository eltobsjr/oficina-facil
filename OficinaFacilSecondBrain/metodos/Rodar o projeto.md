---
tipo: nota
data: 2026-10-30
---

# Rodar o projeto

Passo a passo para subir backend e app, e problemas conhecidos. Arquitetura em [[Arquitetura]]; regras em `CLAUDE.md`.

## Pré-requisitos

Node 22 ou superior, Flutter 3.44, Chrome, Docker (opcional) e `psql` (para conferir o banco).

## Backend

```bash
cd backend
cp .env.example .env        # preencha; o .env é ignorado pelo git
npm install
npx prisma migrate deploy   # aplica as migrations no projeto Supabase do .env
npm run db:seed             # catálogo fictício; o gerente exige a chave de serviço
npm run dev                 # API em http://localhost:3000, Swagger em /docs
```

Variáveis do `.env` (nomes em `backend/.env.example`):

| Variável | Para quê |
|---|---|
| `SUPABASE_URL` | URL do projeto |
| `DATABASE_URL` | conexão da API; em produção e no CI use a do **pooler** (IPv4) |
| `DIRECT_URL` | conexão direta, usada pelo Prisma nas migrations |
| `SUPABASE_SERVICE_ROLE_KEY` | só no backend; criar usuário (UC06) e o seed do gerente |
| `TEST_*` | projeto Supabase de **teste**, só para os testes de integração |
| `SEED_GERENTE_EMAIL`, `SEED_GERENTE_SENHA` | gerente inicial (dados fictícios em desenvolvimento) |

Nunca colar valores no chat nem em arquivo versionado (regra R20).

### Verificação

```bash
npm run lint && npm run format:check && npm run typecheck && npm test   # a cada mudança
bash scripts/smoke.sh                                                    # antes de fechar uma feature
```

O `smoke.sh` contra a API local também percorre uma OS de `ABERTA` a `ENTREGUE` quando recebe `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` (e acha a chave de serviço e a `DIRECT_URL` no `backend/.env`). Cria contas e cadastros fictícios, apaga só o que criou e recusa rodar se houver algum cliente no banco (R19).

`npm test` roda os testes unitários e HTTP (sem banco). Os de integração (`test/integracao`) só rodam com `TEST_DIRECT_URL` (e, para RLS, `TEST_SUPABASE_URL` e `TEST_SUPABASE_PUBLISHABLE_KEY`); sem elas são ignorados.

### Docker

```bash
docker build -t oficina-facil-backend backend
docker run --rm -p 3000:3000 --env-file backend/.env -e NODE_ENV=production oficina-facil-backend
```

A imagem roda como usuário `node` e tem *healthcheck* em `/health`.

## App

```bash
cd mobile
cp env.example.json env.json   # preencha SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY e API_URL
flutter pub get
flutter run -d chrome --dart-define-from-file=env.json
flutter run -d android --dart-define-from-file=env.json
```

`API_URL` precisa terminar em `/api/v1`. No emulador Android o `localhost` do computador é `http://10.0.2.2:3000/api/v1`; num celular físico use o IP do computador na rede.

Sem `--dart-define-from-file=env.json` o app recusa iniciar e explica o que falta.

## Problemas conhecidos

- **Container sem banco (`indisponivel` em `/health`):** a conexão direta do Supabase é só IPv6. Use a string do pooler em `DATABASE_URL`.
- **`flutter build apk` falha com `trustAnchors parameter must be non-empty`:** o Java desta máquina está com o repositório de certificados vazio e o Gradle não consegue baixar bibliotecas novas. Contorno, sem mudar nada permanente:
  ```bash
  cd mobile/android && ./gradlew --stop
  cd .. && JAVA_TOOL_OPTIONS="-Djavax.net.ssl.trustStore=/etc/pki/ca-trust/extracted/java/cacerts -Djavax.net.ssl.trustStorePassword=changeit" \
    flutter build apk --debug --dart-define-from-file=env.json
  ```
- **`pkill -f` no mesmo comando que o contém** mata o próprio shell; encerre processos pela porta (`ss -ltnp`).

## Publicar a API no Render

Decisão e variáveis em [[014 - Hospedagem da API no Render]]. Passos:

1. Render → New Web Service, repositório `oficina-facil`, ramo `main`, linguagem Docker.
2. **Root Directory `backend/`** (resolve o monorepo); plano gratuito; health check `/health`.
3. Variáveis de ambiente no painel: `NODE_ENV=production`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` (pooler IPv4). Não definir `PORT`.
4. Depois do deploy, `GET /health` deve responder `{"status":"ok","banco":"ok"}`, e `GET /api/v1/me` sem token deve responder 401.
5. Segredos só no painel do Render e no `backend/.env`; nunca no chat nem no vault (R20).

## Gerar o APK apontando para a API publicada

O app guarda `API_URL` em tempo de compilação. Para não alterar o `mobile/env.json` (que aponta para o `localhost`), compile com uma cópia temporária:

```bash
cd mobile
# copie env.json para um arquivo temporário (fora do repositório) com API_URL=https://oficina-facil.onrender.com/api/v1
flutter build apk --debug --dart-define-from-file=<arquivo temporário>
# resultado: build/app/outputs/flutter-apk/app-debug.apk; apague o arquivo temporário depois
```

O APK de debug tem cerca de 187 MB. Para enviar ao celular, use link (Drive ou WhatsApp para si mesmo): o Gmail bloqueia anexo `.apk`. No celular, permitir instalar apps de fontes desconhecidas para o navegador ou o Drive. A primeira chamada pode demorar por causa do plano gratuito do Render.

## Gerar os PDFs dos slides

Os slides são HTML (`artefatos/slides/<deck>/slides/*.html` e `deck.json`). Para o PDF de entrega: montar uma página única com todas as seções na ordem do `deck.json`, sem as notas (`<aside>`), com `@page` de 1920×1080, e imprimir com o Chrome (Playwright em Python, `google-chrome` do sistema). As imagens do deck de funcionalidades vêm de `diagramas/`. O roteiro (`Roteiro de fala.md`) vira PDF em A4 a partir do próprio Markdown. Conferir visualmente ao menos duas páginas antes de enviar.

## Trocar o gerente principal

Para o projeto Supabase de desenvolvimento, quando o gerente do seed (fictício) deve dar lugar a uma conta real:

1. No `backend/.env` (ignorado pelo git) defina `NOVO_GERENTE_EMAIL`, `NOVO_GERENTE_SENHA` e, se quiser, `NOVO_GERENTE_NOME`. Nenhum e-mail ou senha real vai para o código ou para o vault (R20, R28, R30).
2. `cd backend && npm run db:trocar-gerente`.
3. O script cria o novo gerente no Auth e em `perfis`, e **apaga todos os outros usuários**. Ele **recusa rodar** se já existir cliente, veículo ou ordem de serviço, para nunca apagar dado real (R19).
4. Mantenha `SEED_GERENTE_EMAIL` e `SEED_GERENTE_SENHA` iguais aos novos, para `npm run db:seed` não recriar o gerente antigo.

Não há cadastro aberto no app de propósito: só o gerente cria contas (UC06, RN09).

## Gerar o APK de release assinado

A chave fica fora do repositório. O `mobile/android/key.properties` (ignorado pelo git) aponta para ela, com `storeFile`, `storePassword`, `keyAlias` e `keyPassword`. Sem esse arquivo o APK de release sai sem assinatura.

```bash
cd mobile
flutter build apk --release --dart-define-from-file=<env com a API publicada>
```

**Fazer cópia de segurança da chave (`~/.android/oficina-facil-release.jks`) e do `key.properties`**: sem os dois não dá para atualizar o app já instalado. Quem tem o APK de debug precisa desinstalar antes de instalar o de release, porque a assinatura muda.

## Publicar o web e a imagem

Ver [[017 - Publicação do web e da imagem pelo GitHub]]: enviar a tag `v*` ou rodar o workflow "Publicar".
