# Quickstart & Validação Ponta a Ponta: Conector MCP (009)

Este guia valida a feature `009-mcp-ai-connector` ponta a ponta após a implementação, referenciando [data-model.md](./data-model.md) e os contratos em [contracts/](./contracts/).

## 1. Pré-requisitos e Ambiente

Variáveis novas em `apps/api/.env` (validadas em `ApiEnvSchema`):

```dotenv
PUBLIC_API_URL=http://localhost:3000
WEB_APP_URL=http://localhost:5173
EMAIL_PROVIDER=console
EMAIL_FROM=FonoGames <no-reply@fonogames.local>
# Em staging/production:
# EMAIL_PROVIDER=resend
# RESEND_API_KEY=re_...
AI_CONNECTION_IDLE_DAYS_PROFESSIONAL=30
AI_CONNECTION_IDLE_DAYS_DEFAULT=90
AI_CONNECTION_EXPIRY_WARNING_DAYS=7
```

Preparação local:

```powershell
pnpm install
pnpm --filter @fono/shared build
pnpm --filter @fono/api db:migrate:deploy
pnpm --filter @fono/api db:generate
pnpm --filter @fono/api openapi:generate
```

Subir API e Web em terminais separados:

```powershell
pnpm --filter @fono/api dev
pnpm --filter @fono/web dev
```

---

## 2. Cenários de Validação

### Cenário A — Discovery e Conexão OAuth via MCP Inspector (US1)
1. Abrir o MCP Inspector (`npx @modelcontextprotocol/inspector`) apontando para `http://localhost:3000/mcp` (Streamable HTTP).
2. Confirmar que o servidor responde `401` com `WWW-Authenticate` apontando para `/.well-known/oauth-protected-resource` (ver [oauth-endpoints.md](./contracts/oauth-endpoints.md)).
3. O Inspector executa DCR (`POST /oauth/register`) e abre o link `/oauth/authorize` no navegador.
4. Fazer login como `PROFISSIONAL` (incluindo MFA), aceitar o termo LGPD, deixar apenas **Leitura** marcada e aprovar.
5. **Esperado**: redirecionamento de volta ao Inspector, troca de `code` + PKCE por `fgat_` + `fgrt_`, e chamada `meu_perfil` retornando nome, `role: PROFISSIONAL` e `grantedScopes: ['fono:read']`.
6. Tentar conectar como `ADMIN`: **esperado** bloqueio `403 AI_CONNECTION_ROLE_NOT_ALLOWED`.

### Cenário B — Leitura clínica, isolamento e minimização (US2 / SC-002 / SC-005)
1. Com a conexão de leitura do Cenário A, invocar `buscar_pacientes`, `ficha_paciente`, `historico_sessoes_paciente` e `resumo_evolucao_paciente`.
2. **Esperado**: dados correspondem ao painel; nenhuma resposta contém `email`, `cpf`, `phone`, `password` ou `firebaseUid`.
3. Invocar `ficha_paciente` com um `patientId` de outro profissional: **esperado** `PATIENT_NOT_FOUND`.
4. Invocar `cadastrar_paciente` com a conexão só-leitura: **esperado** `WRITE_SCOPE_REQUIRED`.

### Cenário C — Cadastro de paciente via IA + confirmação humana + aceite (US3 / US7 / SC-010)
1. Reconectar o mesmo cliente marcando **Leitura + Escrita** (verificar que a conexão anterior vira `REVOKED` com `REPLACED_BY_RECONNECT`).
2. Invocar `cadastrar_paciente` pela IA.
3. **Esperado**: paciente criado como `PENDING_CONFIRMATION`; **nenhum** e-mail logado no console; resposta instrui o profissional a conferir no painel.
4. No `apps/web`, abrir a carteira de pacientes, localizar o badge **Aguardando confirmação**, conferir o e-mail e clicar em **Confirmar e enviar convite**.
5. **Esperado**: e-mail de convite logado pelo `ConsoleEmailSender` com URL `/ativar-conta?token=...`.
6. Abrir a URL de ativação em aba anônima, definir senha e confirmar.
7. **Esperado**: status do paciente muda para `ACTIVE` e o login do paciente funciona sem troca obrigatória de senha.

### Cenário D — Revogação, histórico e expiração por inatividade (US5 / SC-003 / SC-004 / SC-008)
1. Abrir `/configuracoes/conexoes-ia` no `apps/web` (e a tela equivalente no `apps/mobile` com conta `PACIENTE`/`AUTONOMO`).
2. **Esperado**: conexão listada com nome do cliente, escopos, último uso, dias restantes e histórico das chamadas executadas nos Cenários A–C.
3. Clicar em **Revogar** e repetir `meu_perfil` no Inspector: **esperado** `401 Unauthorized` imediato.
4. No teste automatizado do job de expiração, simular `expiresAt` em 6 dias (verifica disparo de aviso) e `expiresAt` no passado (verifica status `EXPIRED` e bloqueio da chamada seguinte).

---

## 3. Suite Automatizada de Validação

```powershell
pnpm --filter @fono/shared test
pnpm --filter @fono/api test
pnpm --filter @fono/api test:e2e
pnpm --filter @fono/web test
pnpm --filter @fono/api typecheck
pnpm --filter @fono/web typecheck
```

Mobile (quando regenerado o OpenAPI):

```powershell
cd apps/mobile
dart run swagger_parser
dart run build_runner build --delete-conflicting-outputs
flutter analyze
flutter test
```
