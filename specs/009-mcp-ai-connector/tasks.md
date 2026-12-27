# Tasks: Conector MCP para Assistentes de IA

**Input**: Design documents from `/specs/009-mcp-ai-connector/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`

**Tests**: Incluídos em todas as stories conforme Princípio IV da Constituição (Test-First e Qualidade Automatizada).

**Organization**: Tarefas organizadas por fase e User Story em ordem de prioridade e dependência (`US1` → `US2` → `US7` → `US3` → `US5` → `US4` → `US6`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos distintos, sem dependência pendente)
- **[Story]**: User Story atendida (`[US1]`..`[US7]`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Dependências, upgrade de Zod e configuração de ambiente.

- [X] T001 Upgrade `zod` para `^3.25.0` nos `package.json` de `packages/shared`, `apps/api` e `apps/web`, instalar `@modelcontextprotocol/sdk` e `resend` em `apps/api/package.json` e executar `pnpm install`
- [X] T002 Atualizar `ApiEnvSchema` em `apps/api/src/config/env.ts` e `apps/api/.env.example` com `PUBLIC_API_URL`, `WEB_APP_URL`, `EMAIL_PROVIDER` (`resend` | `console`), `RESEND_API_KEY`, `EMAIL_FROM`, `AI_CONNECTION_IDLE_DAYS_PROFESSIONAL` (default `30`), `AI_CONNECTION_IDLE_DAYS_DEFAULT` (default `90`), `AI_CONNECTION_EXPIRY_WARNING_DAYS` (default `7`) e atualizar `render.yaml`
- [X] T003 [P] Atualizar testes de ambiente em `apps/api/src/config/env.spec.ts` cobrindo as novas variáveis e exigência de `RESEND_API_KEY` quando `EMAIL_PROVIDER=resend` em staging/production

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema Prisma + migration aditiva, contratos Zod em `packages/shared`, `EmailModule` e middleware de CORS público.

**⚠️ CRITICAL**: Nenhuma User Story começa antes desta fase.

- [X] T004 Adicionar enums (`AiClientStatus`, `AiClientRegistrationType`, `AiConnectionStatus`, `AiConnectionEndReason`, `OAuthScope`, `AiAuditOperation`, `AiAuditOutcome`, `PatientActivationStatus`, `PatientCreationSource`, `PatientInviteStatus`), tabelas (`ai_clients`, `oauth_authorization_requests`, `oauth_authorization_codes`, `ai_connections`, `oauth_refresh_tokens`, `oauth_access_tokens`, `ai_consent_acceptances`, `ai_audit_logs`, `patient_activation_invites`) e colunas aditivas em `patients` (`activationStatus` default `ACTIVE`, `creationSource` default `PANEL`, `createdByAiConnectionId`) e `therapeutic_plan_games` (`releasedLevelNumber`, `removedAt`, `removedByUserId`) em `apps/api/prisma/schema.prisma`
- [X] T005 Criar migration Prisma aditiva em `apps/api/prisma/migrations/` incluindo índice único parcial `CREATE UNIQUE INDEX ai_connections_user_client_active_idx ON ai_connections (user_id, ai_client_id) WHERE status = 'ACTIVE'` e gerar Prisma Client (`pnpm --filter @fono/api db:generate`)
- [X] T006 [P] Criar schemas Zod de OAuth 2.1 (register, authorize, token, revoke, metadata, consent request/decision) em `packages/shared/src/oauth/oauth.schema.ts` e `packages/shared/src/oauth/index.ts` com testes em `packages/shared/src/oauth/oauth.schema.test.ts`
- [X] T007 [P] Criar schemas Zod das 21 tools MCP (inputs, outputs minimizados e códigos de erro) em `packages/shared/src/mcp/mcp.schema.ts` e `packages/shared/src/mcp/index.ts` com testes em `packages/shared/src/mcp/mcp.schema.test.ts`
- [X] T008 [P] Criar schemas Zod de conexões de IA e auditoria em `packages/shared/src/ai-connections/ai-connections.schema.ts` e `packages/shared/src/ai-connections/index.ts` com testes em `packages/shared/src/ai-connections/ai-connections.schema.test.ts`
- [X] T009 [P] Estender schemas de pacientes (`activationMethod`, `temporaryPassword` opcional, `activationStatus`, `creationSource`, `latestInvite`, schemas de confirmação/reenvio/validação/aceite de convite) em `packages/shared/src/patients/patients.schema.ts`, exportar novos domínios em `packages/shared/src/index.ts` e compilar `@fono/shared`
- [X] T010 [P] Implementar `EmailModule` (`EmailSender`, `ResendEmailSender`, `ConsoleEmailSender` sem logar token) e templates PT-BR (`patient-activation-invite` e `ai-connection-expiry-warning`) em `apps/api/src/email/` com testes em `apps/api/src/email/email.service.spec.ts`
- [X] T011 [P] Implementar middleware `PublicCorsMiddleware` (`Access-Control-Allow-Origin: *`, sem `credentials`, expondo `WWW-Authenticate` e `Mcp-Protocol-Version`) para `/.well-known/oauth-*`, `/oauth/register`, `/oauth/token`, `/oauth/revoke` e `/mcp` em `apps/api/src/common/cors/public-cors.middleware.ts` e registrar em `apps/api/src/app.module.ts`

**Checkpoint**: Banco, contratos compartilhados, e-mail e CORS público prontos.

---

## Phase 3: User Story 1 - Conectar uma IA à conta FonoGames via link de login (Priority: P1) 🎯 MVP

**Goal**: Fluxo OAuth 2.1 completo (discovery, DCR + CIMD, authorize com PKCE S256 e resource, login + consentimento web com termo LGPD, emissão/rotação de tokens opacos, revoke) e endpoint `POST /mcp` autenticado respondendo `meu_perfil` + auditoria básica.

**Independent Test**: Conectar um cliente MCP de teste via fluxo OAuth completo (DCR → authorize → consent → token → `POST /mcp` `meu_perfil`), validar bloqueio de `ADMIN`, recusa de consentimento e detecção de reuso de refresh token.

### Implementation for User Story 1

- [X] T012 [P] [US1] Implementar utilitário PKCE S256 e geração/hash SHA-256 de tokens opacos (`fgat_`, `fgrt_`, `fgc_`) em `apps/api/src/oauth/pkce.util.ts`
- [X] T013 [P] [US1] Implementar `OAuthClientsService` (DCR RFC 7591 com validação de `redirect_uris`, rate limit e suporte a CIMD com fetch HTTPS 3 s / 5 KB / cache 24 h) em `apps/api/src/oauth/oauth-clients.service.ts`
- [X] T014 [US1] Implementar `OAuthTokensService` (emissão de `code` 60 s, troca `authorization_code` com PKCE/resource, `refresh_token` com rotação e revogação por reuso, renovação de `lastUsedAt`/`expiresAt` com throttle de 1 h, `revoke` RFC 7009) em `apps/api/src/oauth/oauth-tokens.service.ts`
- [X] T015 [US1] Implementar `WellKnownController` (`/.well-known/oauth-protected-resource`, `/.well-known/oauth-protected-resource/mcp`, `/.well-known/oauth-authorization-server`), `OAuthController` (`/oauth/register`, `/oauth/authorize`, `/oauth/token`, `/oauth/revoke`) e `OAuthConsentController` (`GET/POST /oauth/consent-requests/:requestId` com `FirebaseAuthGuard` + `SessionReadyGuard`, bloqueio de `ADMIN`, termo LGPD obrigatório na 1ª conexão do `PROFISSIONAL`) em `apps/api/src/oauth/` e registrar `OAuthModule` em `apps/api/src/app.module.ts`
- [X] T016 [US1] Implementar `McpBearerGuard` (valida `fgat_`, revalida `user.status`/`deletedAt`/`role`, devolve `401` com `WWW-Authenticate`), `McpAuditService` (grava `ai_audit_logs` sem dados clínicos), `McpServerFactory` + tool `meu_perfil` (`apps/api/src/mcp/tools/common.tools.ts`) e `McpController` (`POST /mcp` stateless via `@modelcontextprotocol/sdk`) em `apps/api/src/mcp/` e registrar `McpModule` em `apps/api/src/app.module.ts`
- [X] T017 [P] [US1] Implementar serviço/hooks (`apps/web/src/features/ai-connections/services/ai-connections.service.ts`, `hooks/useConsentRequest.ts`) e página `/conectar-ia` (`apps/web/src/features/ai-connections/pages/ConnectAiConsentPage.tsx` + `components/ScopeSelector.tsx` + `components/AiTermsDialog.tsx`) integrada ao login Firebase + MFA no `apps/web/src/App.tsx`
- [X] T018 [US1] Escrever testes unitários e HTTP de integração do fluxo OAuth 2.1 + PKCE + consentimento + `POST /mcp` (`meu_perfil`, `401`, bloqueio `ADMIN`, reuso de refresh token) em `apps/api/src/oauth/oauth.service.spec.ts` e `apps/api/src/mcp/mcp-http.spec.ts`

**Checkpoint**: US1 funcional de ponta a ponta (MVP conectável via MCP Inspector / Muse).

---

## Phase 4: User Story 2 - Profissional consulta a carteira de pacientes pela IA (Priority: P1)

**Goal**: 8 tools de leitura e relatórios clínicos para `PROFISSIONAL` com isolamento estrito por `professionalId` e minimização rigorosa de dados (zero e-mail/CPF/telefone).

**Independent Test**: Com conexão de leitura de um `PROFISSIONAL`, invocar as 8 tools e verificar resultados, negação `PATIENT_NOT_FOUND` para paciente de outra carteira e ausência de campos proibidos em todas as respostas.

### Implementation for User Story 2

- [X] T019 [US2] Implementar consultas clínicas e relatórios consolidados (`buscar_pacientes`, `ficha_paciente`, `plano_terapeutico_paciente`, `historico_sessoes_paciente`, `metricas_desempenho_paciente`, `adesao_meta_semanal`, `resumo_evolucao_paciente`, `comparativo_carteira`) em `apps/api/src/mcp/services/mcp-clinical-read.service.ts` filtrando sempre por `professionalId` e `removedAt: null`
- [X] T020 [US2] Registrar tools de leitura e relatórios em `apps/api/src/mcp/tools/professional-read.tools.ts` e `apps/api/src/mcp/tools/professional-reports.tools.ts` e conectá-las no `McpServerFactory`
- [X] T021 [US2] Escrever testes de segurança cross-tenant (IDOR → `PATIENT_NOT_FOUND`) e contrato de minimização (zero `email`, `cpf`, `phone`, `password`, `token`, `firebaseUid` em todas as saídas — SC-005) em `apps/api/src/mcp/professional-read.tools.spec.ts`

**Checkpoint**: Profissional consulta toda a carteira e relatórios via IA com isolamento e LGPD garantidos.

---

## Phase 5: User Story 7 - Ativação de pacientes por convite por e-mail (Priority: P2)

**Goal**: Fluxo de convite por e-mail de 72 h (uso único) como padrão no painel e obrigatório para confirmação humana de pacientes criados pela IA, mantendo senha temporária como alternativa explícita no painel.

**Independent Test**: Cadastrar paciente no painel por convite (e por senha temporária), confirmar paciente em `PENDING_CONFIRMATION`, validar/aceitar convite em `/ativar-conta`, testar expiração e reenvio invalidando o link anterior.

### Implementation for User Story 7

- [X] T022 [US7] Implementar `PatientInvitesService` e `PatientInvitesController` (`POST /patients/:patientId/invite/confirm`, `POST /patients/:patientId/invite/resend`, `GET /patient-invites/validate`, `POST /patient-invites/accept` criando usuário no Firebase Auth apenas no aceite) em `apps/api/src/patients/patient-invites.service.ts` e `apps/api/src/patients/patient-invites.controller.ts`
- [X] T023 [US7] Atualizar `PatientsService` (`apps/api/src/patients/patients.service.ts`) para suportar `activationMethod: 'INVITE' | 'TEMPORARY_PASSWORD'` em `createPatient`, incluir `activationStatus`, `creationSource` e `latestInvite` em `PatientSummary` e filtrar `removedAt: null` nos jogos liberados
- [X] T024 [P] [US7] Atualizar consultas de jogos liberados em `apps/api/src/games/games.service.ts` e `apps/api/src/games/game-sessions.service.ts` para respeitar `TherapeuticPlanGame.removedAt IS NULL`
- [X] T025 [P] [US7] Implementar página pública `/ativar-conta` em `apps/web/src/features/auth/pages/ActivateAccountPage.tsx` e serviço de convites em `apps/web/src/features/patients/services/patients.service.ts`
- [X] T026 [US7] Atualizar tela de cadastro e listagem de pacientes no web (`apps/web/src/features/patients/`) com `ActivationStatusBadge.tsx`, `ConfirmInviteDialog.tsx`, `ResendInviteButton.tsx` e seleção de convite padrão vs. senha temporária opcional
- [X] T027 [US7] Escrever testes unitários e HTTP do fluxo completo de convite (criação por convite, confirmação de paciente IA com correção de e-mail, aceite, link expirado, reenvio invalidando anterior, preservação de senha temporária) em `apps/api/src/patients/patient-invites.service.spec.ts`

**Checkpoint**: Jornada unificada de ativação por convite funcionando no painel e pronta para receber pacientes da IA.

---

## Phase 6: User Story 3 - Profissional executa ações clínicas pela IA (Priority: P2)

**Goal**: 6 tools de escrita para `PROFISSIONAL` (exigindo `fono:write`): `cadastrar_paciente` (status `PENDING_CONFIRMATION`, sem envio de e-mail, limite 10/h), `atualizar_paciente`, `salvar_plano_terapeutico`, `prescrever_jogo`, `remover_jogo_do_plano` (soft delete) e `configurar_meta_semanal`.

**Independent Test**: Verificar `WRITE_SCOPE_REQUIRED` sem `fono:write`; com `fono:write`, executar as 6 tools, confirmar que `cadastrar_paciente` não envia e-mail e respeita limite de 10/h, e que `remover_jogo_do_plano` aplica soft delete preservando sessões.

### Implementation for User Story 3

- [X] T028 [US3] Implementar `McpClinicalWriteService` em `apps/api/src/mcp/services/mcp-clinical-write.service.ts` (reutilizando validações de domínio, `cadastrar_paciente` com `PENDING_CONFIRMATION` + limite 10/h via `ai_audit_logs`, soft delete `removedAt` em `remover_jogo_do_plano`, upsert em `prescrever_jogo`)
- [X] T029 [US3] Registrar as 6 tools de escrita em `apps/api/src/mcp/tools/professional-write.tools.ts` com checagem de escopo `fono:write` (`WRITE_SCOPE_REQUIRED`) e conectá-las no `McpServerFactory`
- [X] T030 [US3] Escrever testes cobrindo `WRITE_SCOPE_REQUIRED`, `PATIENT_CREATE_RATE_LIMIT` (10/h), zero e-mail disparado em `cadastrar_paciente`, soft delete de jogo no plano e bloqueio de funções proibidas (FR-027) em `apps/api/src/mcp/professional-write.tools.spec.ts`

**Checkpoint**: Escrita clínica via IA completa e protegida por escopo, rate limit e confirmação humana.

---

## Phase 7: User Story 5 - Gerenciar, auditar, expirar e revogar conexões de IA (Priority: P2)

**Goal**: Endpoints REST e telas web/mobile "Conexões de IA" (lista, dias restantes até expiração, histórico de 90 dias, revogação manual), job diário de expiração por inatividade (30/90 d) + aviso 7 dias antes (e-mail + push FCM) e revogação automática em eventos de segurança (FR-021).

**Independent Test**: Listar conexões, ver histórico, revogar manualmente e confirmar `401` imediato; testar revogação automática em `password-changed`/`logout`; testar job de aviso (7 d antes) e expiração (`EXPIRED`).

### Implementation for User Story 5

- [X] T031 [US5] Implementar `AiConnectionsService` e `AiConnectionsController` (`GET /ai-connections`, `DELETE /ai-connections/:connectionId`, `GET /ai-connections/:connectionId/audit`, `revokeAllForUser`) em `apps/api/src/ai-connections/` e registrar `AiConnectionsModule` em `apps/api/src/app.module.ts`
- [X] T032 [US5] Implementar `AiConnectionsSchedulerService` (`@Cron` diário) para marcar conexões `EXPIRED`, enviar aviso 7 dias antes (e-mail via `EmailModule` + push via `FcmPushService` quando houver dispositivo ativo) e purgar tokens expirados (> 7 d) e logs (> 365 d) em `apps/api/src/ai-connections/ai-connections-scheduler.service.ts`
- [X] T033 [US5] Integrar `AiConnectionsService.revokeAllForUser` nos fluxos de `password-changed`, `logout` e desativação de conta em `apps/api/src/auth/auth.service.ts`
- [X] T034 [P] [US5] Implementar página `/configuracoes/conexoes-ia` (`AiConnectionsPage.tsx`, `ConnectionCard.tsx`, `AuditHistorySheet.tsx`, hooks `useAiConnections`, `useRevokeConnection`, `useConnectionAudit`) em `apps/web/src/features/ai-connections/` e adicionar link na navegação em `apps/web/src/App.tsx`
- [X] T035 [US5] Escrever testes do `AiConnectionsService`, `AiConnectionsSchedulerService` (aviso 7 d e expiração 30/90 d) e revogação automática em `apps/api/src/ai-connections/ai-connections.service.spec.ts`

**Checkpoint**: Gestão completa, auditoria, expiração por inatividade e revogação funcionando no backend e web.

---

## Phase 8: User Story 4 - Paciente/responsável e autônomo consultam o próprio progresso (Priority: P2)

**Goal**: 3 tools de autoatendimento (`meu_historico`, `meu_progresso`, `ajustar_lembretes`) para `PACIENTE` e `AUTONOMO`, respeitando limites do perfil (paciente não altera dias/horário prescritos pelo profissional).

**Independent Test**: Conectar como `PACIENTE` e como `AUTONOMO`, consultar histórico/progresso, alterar preferência de lembrete com `fono:write` e confirmar que `PACIENTE` só vê jogos liberados e não acessa dados de terceiros.

### Implementation for User Story 4

- [X] T036 [US4] Implementar `McpSelfService` e registrar `meu_historico`, `meu_progresso` e `ajustar_lembretes` em `apps/api/src/mcp/tools/self.tools.ts`, conectando ao `McpServerFactory` apenas para `PACIENTE` e `AUTONOMO`
- [X] T037 [US4] Escrever testes das tools de `PACIENTE`/`AUTONOMO` (isolamento, filtro de jogos liberados, restrição de `ajustar_lembretes` para `PACIENTE`) em `apps/api/src/mcp/self.tools.spec.ts`

---

## Phase 9: User Story 6 - Catálogo de jogos e conteúdo terapêutico (Priority: P3)

**Goal**: Tools `listar_jogos`, `detalhar_jogo` e `listar_areas_terapeuticas` disponíveis para todos os perfis conectados (com filtro de jogos liberados para `PACIENTE`).

**Independent Test**: Invocar as 3 tools com `PROFISSIONAL`, `AUTONOMO` e `PACIENTE`, confirmando conteúdo ativo/publicado e restrição ao plano no caso de `PACIENTE`.

### Implementation for User Story 6

- [X] T038 [US6] Implementar `listar_jogos`, `detalhar_jogo` e `listar_areas_terapeuticas` em `apps/api/src/mcp/tools/common.tools.ts` e testes em `apps/api/src/mcp/common.tools.spec.ts`

---

## Phase 10: Polish, OpenAPI, Mobile & Cross-Cutting Validation

**Purpose**: Regenerar OpenAPI, implementar tela mobile "Conexões de IA", validar typecheck/lint/testes em todo o monorepo.

- [X] T039 Atualizar documentação Swagger/OpenAPI para as rotas novas (`AiConnectionsController`, `PatientInvitesController`, `PatientsController`) e executar `pnpm --filter @fono/api openapi:generate`
- [X] T040 Regenerar client Dart em `apps/mobile` (`dart run swagger_parser` + `dart run build_runner build --delete-conflicting-outputs`) e implementar tela "Conexões de IA" para `PACIENTE`/`AUTONOMO` em `apps/mobile/lib/features/ai_connections/` (`data/ai_connections_repository.dart`, `presentation/pages/ai_connections_page.dart`, `presentation/widgets/connection_tile.dart`, `audit_history_sheet.dart`) com `Semantics` e testes de widget
- [X] T041 [P] Adicionar testes web (Vitest) para `ConnectAiConsentPage`, `AiConnectionsPage` e `ActivateAccountPage` em `apps/web/src/features/`
- [X] T042 Executar validação completa do monorepo (`pnpm --filter @fono/shared test`, `pnpm --filter @fono/api lint && typecheck && build && test`, `pnpm --filter @fono/web lint && typecheck && build && test`, `flutter analyze && flutter test` em `apps/mobile`) e conferir critérios de `quickstart.md`

---

## Dependencies & Execution Order

- **Phase 1 → Phase 2** (bloqueia todas as stories).
- **US1 (Phase 3)** é o MVP e base para as tools MCP das demais stories.
- **US2 (Phase 4)** depende de US1.
- **US7 (Phase 5)** depende de Phase 2 e desbloqueia o fluxo de confirmação de **US3 (Phase 6)**.
- **US5 (Phase 7)**, **US4 (Phase 8)** e **US6 (Phase 9)** dependem de US1 e podem ser executadas em paralelo após US1.
- **Phase 10** consolida OpenAPI, mobile e validação final.

## Implementation Strategy

- **MVP**: Phases 1 + 2 + 3 (`US1`) + 4 (`US2`) — conector OAuth 2.1 funcional com leitura clínica segura.
- **Entrega completa**: Phases 5 (`US7`) + 6 (`US3`) + 7 (`US5`) + 8 (`US4`) + 9 (`US6`) + 10 (Polish & Mobile).
