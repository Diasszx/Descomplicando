# Fluxo de Ambientes & Deploy (`staging` vs `main`) — FonoGames

Este documento define o fluxo oficial de desenvolvimento, validação em ambiente de testes (**staging**) e promoção segura para **produção** (`main`) utilizando **GitHub + Neon PostgreSQL + Render**.

---

## 1. Visão Geral dos Ambientes

| Ambiente | Branch Git | Banco de Dados (Neon) | Serviços no Render | Indicador Visual |
| :--- | :--- | :--- | :--- | :--- |
| **Desenvolvimento** | `feat/*`, `fix/*` | Local / Dev | `localhost` | Nenhum |
| **Testes (Staging)** | `staging` | Branch `staging` no Neon | `fono-api-staging` + `fono-web-staging` | Faixa âmbar no topo (`VITE_APP_ENV=staging`) |
| **Produção** | `main` | Branch `main` no Neon | `fono-api` + `fono-web` | Nenhum (`VITE_APP_ENV=production`) |

---

## 2. Fluxo de Trabalho no Dia a Dia

```text
1. Criar branch a partir de staging:
   git checkout staging && git pull origin staging
   git checkout -b feat/nome-do-jogo

2. Desenvolver, testar localmente e abrir Pull Request para `staging`.

3. Merge na `staging`:
   - GitHub Actions roda o CI (lint, typecheck, testes, Gitleaks).
   - Com o CI verde, o Render faz deploy automático em `fono-api-staging` e `fono-web-staging`
     (aplicando migrations apenas no banco `staging` do Neon).

4. Validação pelo Usuário Teste:
   - O usuário teste acessa a URL de staging (identificada pela faixa "Ambiente de Testes (Staging)").
   - Se encontrar ajustes, novos PRs vão para `staging` até aprovar.

5. Promoção para Produção (`main`):
   - Abra um Pull Request de `staging` -> `main`.
   - Após revisão e CI verde, faça o merge na `main`.
   - O Render faz deploy automático em produção (`fono-api` + `fono-web`).
```

---

## 3. Configuração Inicial na Infraestrutura (Passo a Passo)

### A) Neon PostgreSQL (Branch de Testes)
1. Acesse o projeto no painel do **Neon**.
2. Em **Branches**, clique em **Create Branch** a partir de `main` e nomeie como **`staging`**.
3. Copie a **Connection String (Pooled)** da branch `staging` (com `?sslmode=require`).

> **Dica:** Sempre que o banco de testes ficar poluído com dados fictícios, você pode resetar a branch `staging` no Neon em 1 clique sem afetar produção.

### B) Render (Serviços de Staging)
Crie dois serviços espelho apontando para a branch **`staging`** do repositório:

1. **`fono-api-staging`** (Web Service — Node):
   - **Branch:** `staging`
   - **Auto-Deploy:** After CI Checks Pass (`checksPass`)
   - **Build Command:**
     `pnpm install --frozen-lockfile --prod=false && pnpm --filter @fono/shared build && pnpm --filter @fono/api db:generate && pnpm --filter @fono/api build && pnpm --filter @fono/api db:migrate:deploy`
   - **Start Command:** `node apps/api/dist/src/main.js`
   - **Health Check Path:** `/health`
   - **Variáveis de ambiente:**
     - `NODE_ENV=production`
     - `PORT=10000`
     - `DATABASE_URL=<connection-string-neon-staging>`
     - `CORS_ORIGINS=https://fono-web-staging.onrender.com`
     - `AXIOM_DATASET=fono-staging-logs` *(opcional)*
     - Credenciais do Firebase Admin (`staging`)

2. **`fono-web-staging`** (Static Site):
   - **Branch:** `staging`
   - **Auto-Deploy:** After CI Checks Pass (`checksPass`)
   - **Build Command:**
     `pnpm install --frozen-lockfile --prod=false && pnpm --filter @fono/shared build && pnpm --filter @fono/web build`
   - **Publish Directory:** `apps/web/dist`
   - **Rewrite Rule:** `/*` → `/index.html` (Rewrite)
   - **Variáveis de ambiente:**
     - `VITE_APP_ENV=staging` *(ativa automaticamente a faixa "Ambiente de Testes" no topo)*
     - `VITE_API_URL=https://fono-api-staging.onrender.com`
     - `VITE_MEDIA_BASE_URL=<url-publica-midia-staging>`
     - `VITE_FIREBASE_*` *(chaves do projeto Firebase de staging)*

### C) Firebase Auth
- **Recomendado:** Criar um projeto Firebase separado (`fono-staging`) para isolar completamente contas de teste e `firebaseUid`.
- **Alternativa rápida:** Se reutilizar o mesmo projeto Firebase no início, adicione `fono-web-staging.onrender.com` em *Authentication → Settings → Authorized domains* e utilize e-mails exclusivos para testes.

### D) Proteção de Branch no GitHub
Em **Settings → Branches → Branch protection rules** para `main`:
- Marque **Require a pull request before merging**.
- Marque **Require status checks to pass before merging** (selecionando os jobs do CI).
- Isso impede pushes acidentais direto em produção.
