# Implementation Plan: Conector MCP para Assistentes de IA

**Branch**: `009-mcp-ai-connector` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/009-mcp-ai-connector/spec.md`

## Summary

Disponibilizar o FonoGames como **conector MCP remoto** para qualquer IA compatível (Muse, Claude, ChatGPT etc.):

- **Autorização**: OAuth 2.1 com auto-registro de clientes, link de login no `apps/web` (Firebase + MFA) e consentimento com escopos `fono:read` e `fono:write`.
- **Conexões**: expiram por inatividade (30 d profissional / 90 d paciente/autônomo), com aviso 7 dias antes e revogação manual ou automática.
- **Tools**: 22 tools por perfil, com minimização de dados e auditoria de toda chamada.
- **Ativação de pacientes (painel e IA)**: passa a usar **convite por e-mail** com token próprio de 72 h. Pacientes criados pela IA exigem confirmação humana antes do envio.

**Abordagem técnica**:

- **API**:
  - três módulos novos no `apps/api`: `OAuthModule` (Authorization Server), `McpModule` (endpoint Streamable HTTP stateless com o SDK oficial) e `AiConnectionsModule` (gestão, auditoria, expiração);
  - `EmailModule` (Resend) e extensão de `PatientsModule` para convites.
- **Contratos**: Zod em `packages/shared/src/{oauth,mcp,ai-connections,patients}`.
- **Web**: telas de consentimento, conexões, ativação de conta e status de convite.
- **Mobile**: tela de conexões para paciente/autônomo.

Detalhes em [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5.7 estrito (Node.js 22+) em `apps/api`, `apps/web` e `packages/shared`; Dart/Flutter stable em `apps/mobile`.

**Primary Dependencies**:
- **Já existentes**: NestJS 10, Prisma 6, `nestjs-zod`, `@nestjs/swagger`, `@nestjs/throttler`, `@nestjs/schedule`, `firebase-admin`, React 18 + Vite + shadcn/ui + TanStack Query + React Hook Form, Flutter + Riverpod + Dio/Retrofit + `swagger_parser`.
- **Novas**: `@modelcontextprotocol/sdk` (servidor MCP), `resend` (e-mail transacional) e upgrade de `zod` para `^3.25` (R16).

**Storage**: PostgreSQL (Neon) via Prisma. Novas tabelas: `ai_clients`, `ai_connections`, `oauth_authorization_requests`, `oauth_authorization_codes`, `oauth_refresh_tokens`, `oauth_access_tokens`, `ai_consent_acceptances`, `ai_audit_logs`, `patient_activation_invites`. Colunas novas em `patients` e `therapeutic_plan_games` (ver [data-model.md](./data-model.md)).

**Testing**:
- **API**: Jest + Supertest. Testes unitários dos services OAuth/MCP/convites; integração HTTP do fluxo OAuth completo com PKCE; testes 403 cross-tenant em todas as tools de profissional; teste de contrato de minimização (SC-005).
- **Web**: Vitest para hooks e páginas.
- **Mobile**: `flutter test`.

**Target Platform**: API no Render (Linux, Node 22); Web SPA estática no Render; mobile Android/iOS.

**Project Type**: monorepo web-service + SPA + mobile.

**Performance Goals**: p95 < 3 s em tools de leitura (SC-006, desconsiderando cold start do Render free, ver R17); 100 req/min por conexão.

**Constraints**:
- **Dados**: zero dados clínicos em logs; respostas minimizadas; tokens persistidos apenas como hash.
- **Revogação e expiração**: revogação efetiva em menos de 1 min; link de convite de 72 h, uso único.
- **Endpoint MCP**: stateless, compatível com múltiplas instâncias.

**Scale/Scope**: volume inicial de centenas de profissionais e milhares de pacientes. 22 tools, 4 telas web novas, 1 tela mobile nova, 1 fluxo de cadastro alterado.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Verificação | Status |
|---|---|---|
| I. Monorepo e contratos compartilhados | Schemas de input/output das tools MCP, DTOs OAuth, conexões e convites definidos em `packages/shared` e expostos no `openapi.json` (rotas REST). Mobile consome o client gerado. Nenhum import entre apps | ✅ |
| II. TypeScript zero-any | Tipos inferidos dos schemas Zod. Handlers de tools tipados via `z.infer` | ✅ |
| III. Segurança: identidade vs. autorização | Firebase só no login do consentimento e no aceite de convite. Escopos, conexões e roles no PostgreSQL. O guard MCP resolve `userId`/`role` do banco a partir do token, nunca de argumentos da tool | ✅ |
| III. MFA | Consentimento protegido por `FirebaseAuthGuard` + `SessionReadyGuard` (MFA obrigatório para PROFISSIONAL, troca de senha pendente bloqueia) | ✅ |
| III. Menor privilégio / IDOR | Todas as tools de profissional filtram por `professionalId` da conexão; acesso a paciente de outra carteira retorna "não encontrado"; testes 403/negação obrigatórios | ✅ |
| III. Rate limiting | Throttler por conexão + limites estritos em OAuth e `cadastrar_paciente` (R11) | ✅ |
| III. Sessão de 30 min | Continua valendo para web/mobile. As conexões de IA são credenciais delegadas de longa duração por decisão de produto (D8) | ⚠️ Justificado |
| III. CORS restrito | CORS aberto sem credenciais apenas nas rotas públicas OAuth/MCP (R10) | ⚠️ Justificado |
| III. Segredos | `RESEND_API_KEY`, `EMAIL_FROM`, `PUBLIC_API_URL`, `WEB_APP_URL` validados no `ApiEnvSchema` | ✅ |
| IV. Test-first / CI | Testes por story, incluindo fluxo OAuth E2E e minimização. Pipeline inalterado (lint/build/test/migrations) | ✅ |
| V. Frontend feature-based e design system | `apps/web/src/features/ai-connections/` e `features/patients` (convite). Tokens semânticos, shadcn, estados loading/empty/error | ✅ |
| VI. Banco: migrations e soft delete | Migrations Prisma aditivas, sem `DROP`. `TherapeuticPlanGame` ganha soft delete (`removedAt`). Conexões e convites nunca são apagados fisicamente (exceto purga de auditoria com mais de 365 d) | ✅ |
| VII. Observabilidade | Auditoria clínica no PostgreSQL. Axiom recebe só métricas sem tokens nem dados clínicos | ✅ |
| Guardrails mobile | Client gerado via `swagger_parser`, `flutter_secure_storage` inalterado, Semantics nas telas novas | ✅ |

**Resultado do gate**: APROVADO, com 2 desvios justificados em Complexity Tracking.

**Re-check pós-design (Phase 1)**: APROVADO. O data model mantém soft delete e indexação por `professionalId`. Os contratos não expõem campos proibidos. Nenhum novo desvio surgiu.

## Project Structure

### Documentation (this feature)

```text
specs/009-mcp-ai-connector/
├── plan.md              # Este arquivo
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   ├── oauth-endpoints.md    # Authorization Server + metadados
│   ├── mcp-tools.md          # Catálogo das 22 tools (input/output/escopo/perfil)
│   ├── rest-api.md           # Conexões de IA, convites, mudanças em /patients
│   └── emails.md             # Templates de convite e aviso de expiração
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
packages/shared/src/
├── oauth/                       # schemas RFC (register, authorize, token, revoke, metadata)
├── mcp/                         # input/output schemas de cada tool + códigos de erro
├── ai-connections/              # listagem, histórico, revogação, consent request/decision
└── patients/                    # + activationMethod, status de ativação, convites

apps/api/
├── prisma/schema.prisma         # novas tabelas/colunas + migration aditiva
└── src/
    ├── oauth/                   # OAuthModule
    │   ├── well-known.controller.ts
    │   ├── oauth.controller.ts          # register, authorize, token, revoke
    │   ├── oauth-consent.controller.ts  # GET/POST requests (usado pelo web, FirebaseAuthGuard)
    │   ├── oauth-clients.service.ts     # DCR + CIMD
    │   ├── oauth-tokens.service.ts      # emissão/rotação/hash
    │   └── pkce.util.ts
    ├── mcp/                     # McpModule
    │   ├── mcp.controller.ts            # POST /mcp (Streamable HTTP stateless)
    │   ├── mcp-bearer.guard.ts          # valida token → AiConnectionContext
    │   ├── mcp-server.factory.ts        # registra tools por role/escopo
    │   ├── mcp-audit.interceptor.ts
    │   └── tools/
    │       ├── common.tools.ts          # meu_perfil, catálogo
    │       ├── professional-read.tools.ts
    │       ├── professional-reports.tools.ts
    │       ├── professional-write.tools.ts
    │       └── self.tools.ts            # paciente/autônomo
    ├── ai-connections/          # AiConnectionsModule (listar, histórico, revogar, expiração, job)
    ├── email/                   # EmailModule (EmailSender, Resend/Console, templates)
    ├── patients/                # + patient-invites.service/controller, reports queries
    ├── auth/                    # hooks de revogação em password-changed/logout
    └── common/cors/public-cors.middleware.ts

apps/web/src/features/
├── ai-connections/
│   ├── pages/ConnectAiConsentPage.tsx   # /conectar-ia?request=...
│   ├── pages/AiConnectionsPage.tsx      # /configuracoes/conexoes-ia
│   ├── components/ (ConnectionCard, AuditHistorySheet, ScopeSelector, AiTermsDialog)
│   ├── hooks/ (useConsentRequest, useAiConnections, useRevokeConnection, useConnectionAudit)
│   └── services/ai-connections.service.ts
├── auth/pages/ActivateAccountPage.tsx   # /ativar-conta?token=...
└── patients/
    ├── components/ (ActivationStatusBadge, ConfirmInviteDialog, ResendInviteButton)
    └── (formulário de cadastro: convite padrão + alternativa senha temporária)

apps/mobile/lib/features/ai_connections/
├── data/ai_connections_repository.dart
├── presentation/pages/ai_connections_page.dart
└── presentation/widgets/ (connection_tile.dart, audit_history_sheet.dart)
```

**Structure Decision**: monorepo existente. O backend MCP/OAuth vive no `apps/api` para reutilizar domínio e Prisma (R1). As UIs de consentimento e gestão ficam no `apps/web` em feature `ai-connections`. O mobile recebe só a tela de conexões para paciente/autônomo; as telas de profissional dependem da 010 (R18).

## Fluxo de Conexão (visão de arquitetura)

```mermaid
sequenceDiagram
  participant IA as IA (Muse)
  participant API as apps/api (OAuth + MCP)
  participant WEB as apps/web
  participant U as Usuário
  IA->>API: POST /mcp (sem token)
  API-->>IA: 401 + WWW-Authenticate (resource_metadata)
  IA->>API: GET /.well-known/oauth-protected-resource e oauth-authorization-server
  IA->>API: POST /oauth/register (DCR) ou client_id URL (CIMD)
  IA->>U: Link GET /oauth/authorize (PKCE, resource, scope)
  U->>API: abre link
  API-->>U: 302 WEB /conectar-ia?request=ID
  U->>WEB: login Firebase + MFA
  WEB->>API: GET /oauth/consent-requests/ID
  U->>WEB: aprova (Leitura e opcional Escrita, termo LGPD)
  WEB->>API: POST /oauth/consent-requests/ID/decision
  API-->>WEB: redirectUrl com code
  WEB-->>IA: redirect_uri?code&state
  IA->>API: POST /oauth/token (code + code_verifier)
  API-->>IA: access_token 1h + refresh_token rotativo
  IA->>API: POST /mcp tools/call (Bearer)
  API-->>IA: resultado minimizado + auditoria
```

## Fases de Entrega (ordem sugerida para /speckit-tasks)

1. **Fundação**: upgrade de Zod; migrations; env schema; `EmailModule`; middleware de CORS público; schemas em `packages/shared`.
2. **US1, conexão OAuth (P1)**: well-known, DCR/CIMD, authorize, consent (API + web), token/refresh/revoke, guard MCP, tool `meu_perfil`, auditoria básica.
3. **US2, leitura e relatórios do profissional (P1)**: tools FR-040..047 + testes cross-tenant + minimização.
4. **US7, convites (P2)**, pré-requisito do cadastro via IA: convite no painel, aceite web, reenvio, status.
5. **US3, escrita do profissional (P2)**: tools FR-050..057 (inclui soft delete de `TherapeuticPlanGame`).
6. **US5, gestão, expiração e revogação (P2)**: tela web/mobile, histórico, job de expiração e aviso, hooks FR-021.
7. **US4, paciente/autônomo (P2)** e **US6, catálogo (P3)**.

## Riscos

| Risco | Mitigação |
|---|---|
| Cold start do Render free faz o cliente MCP dar timeout | Recomendar plano pago antes do lançamento (R17) |
| Diferenças de implementação OAuth entre clientes MCP (DCR vs CIMD) | Suportar ambos; testar com MCP Inspector e ao menos 2 clientes reais no quickstart |
| A mudança no cadastro do painel quebra o client mobile/web | `temporaryPassword` vira opcional (aditivo); `activationMethod` com default `INVITE`; regenerar OpenAPI → mobile no mesmo PR |
| E-mails de convite caem em spam | Domínio próprio com SPF/DKIM/DMARC no Resend; texto sem palavras de phishing |
| Abuso via DCR aberto | Rate limit por IP, bloqueio manual de clientes, consentimento sempre obrigatório |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Credencial delegada de longa duração (expira por inatividade de 30/90 d) além do timeout de sessão de 30 min | Decisão de produto D8: a IA precisa operar sem novo login a cada uso | Sessão de 30 min inviabilizaria o uso por IAs; a mitigação vem de escopos, revogação imediata, auditoria e expiração por inatividade |
| CORS `*` (sem credenciais) nas rotas públicas OAuth/MCP | Clientes MCP baseados em navegador e discovery RFC 9728/8414 exigem acesso cross-origin | Allowlist de origens é impossível com auto-registro aberto (D6). Bearer token não é cookie, então não há risco de CSRF |
| Authorization Server OAuth próprio | O Firebase não atua como AS para terceiros; escopos, conexões e expiração são regras de negócio no PostgreSQL | IdP externo (Auth0/WorkOS) duplicaria identidade e custo, contrariando "Firebase = identidade única" |
