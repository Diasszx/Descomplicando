# Tasks: Acesso de Profissionais no Aplicativo Mobile

**Input**: Design documents from `/specs/010-mobile-professional-access/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`

**Tests**: Incluídos em todas as stories conforme Princípio IV da Constituição (`flutter test` e `jest`).

**Organization**: Tarefas organizadas por fase e User Story (`US1` → `US2` → `US3` → `US4`).

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup & OpenAPI Sync

- [X] T001 Adicionar `qr_flutter: ^4.1.0` em `apps/mobile/pubspec.yaml` e executar `flutter pub get`
- [X] T002 Adicionar DTOs Swagger explícitos para `AiConnectionsController` (`AiConnectionsListResponseDto`, `AiConnectionAuditListResponseDto`) e endpoints de convite em `PatientsController` (`ConfirmPatientInviteRequestDto`, `PatientInviteActionResponseDto`) em `apps/api/src/openapi/dto/api.dto.ts`, `apps/api/src/ai-connections/ai-connections.controller.ts` e `apps/api/src/patients/patients.controller.ts`
- [X] T003 Executar `pnpm --filter @fono/api openapi:generate` e regenerar os clients Dart em `apps/mobile` (`dart run swagger_parser` + `dart run build_runner build --delete-conflicting-outputs`)

---

## Phase 2: Foundational (Blocking Prerequisites)

- [X] T004 Atualizar `apps/mobile/lib/core/api/api_providers.dart` para expor o `AiConnectionsClient` (ou `DefaultClient`) e `PatientsClient` gerados via Riverpod
- [X] T005 [P] Atualizar `apps/api/src/auth/biometric-auth.service.ts` para garantir compatibilidade do login biométrico com perfis `PROFISSIONAL` que já concluíram MFA no dispositivo e atualizar testes em `apps/api/src/auth/biometric-auth.service.spec.ts`

**Checkpoint**: Contratos Dart gerados e providers prontos.

---

## Phase 3: User Story 1 - Login do Profissional com MFA TOTP e Biometria no Mobile (Priority: P1) 🎯 MVP

**Goal**: Desbloquear `PROFISSIONAL` no app mobile, manter `ADMIN` bloqueado, implementar `MfaSetupPage` (QR Code + chave copiável + 6 dígitos) e `MfaVerifyPage`, e permitir opt-in biométrico após MFA verificado.

**Independent Test**: Testar transições `AuthRequiresMfaSetup` → `AuthAuthenticated`, `AuthRequiresMfaVerify` → `AuthAuthenticated` e bloqueio exclusivo de `ADMIN` em `auth_controller_test.dart`.

- [X] T006 [US1] Atualizar `apps/mobile/lib/features/auth/domain/auth_state.dart` substituindo `AuthRequiresMfaUnsupported` por `AuthRequiresMfaSetup` e `AuthRequiresMfaVerify` (incluindo ambos em `hasActiveSession`)
- [X] T007 [US1] Atualizar `apps/mobile/lib/features/auth/data/auth_repository.dart` adicionando `setupMfa()` (`POST /auth/mfa/setup`) e `verifyMfa(String code)` (`POST /auth/mfa/verify`) via client gerado
- [X] T008 [US1] Atualizar `apps/mobile/lib/features/auth/application/auth_controller.dart` para liberar `PROFISSIONAL` (mantendo apenas `ADMIN` em `AuthRoleBlocked`), tratar `MFA_SETUP`/`MFA_VERIFY` e expor `startMfaSetup()` e `verifyMfaCode(code)`
- [X] T009 [P] [US1] Implementar `apps/mobile/lib/features/auth/presentation/pages/mfa_setup_page.dart` (QR Code via `qr_flutter`, chave manual copiável, campo 6 dígitos com `Semantics`) e `apps/mobile/lib/features/auth/presentation/pages/mfa_verify_page.dart`
- [X] T010 [US1] Atualizar `apps/mobile/lib/features/auth/presentation/pages/role_blocked_page.dart` e `apps/mobile/lib/app/app_router.dart` para rotear `/mfa/setup`, `/mfa/verify` e direcionar `PROFISSIONAL` para o shell profissional
- [X] T011 [US1] Escrever testes unitários e de widget para MFA e liberação de `PROFISSIONAL` (e bloqueio de `ADMIN`) em `apps/mobile/test/features/auth/professional_mfa_auth_test.dart`

---

## Phase 4: User Story 2 - Shell Profissional, Contexto Clínico e Trava de Sessão (Priority: P1)

**Goal**: 4 abas (`Pacientes`, `Jogos`, `Progresso`, `Perfil`), banner fixo de contexto clínico ("Modo Teste Livre" vs. "Atendendo: Paciente") bloqueado durante partidas, gravação de sessões no prontuário do paciente selecionado e trava opcional de sessão (`local_auth`).

**Independent Test**: Validar alternância de contexto, bloqueio durante partida e proteção via `local_auth` ao tentar sair da sessão travada.

- [X] T012 [US2] Implementar `ClinicalContextController` (`clinicalContextProvider`: `selectedPatient`, `isSessionLocked`, `isGameInProgress`, `selectPatient`, `clearPatient`, `lockSession`, `unlockSessionWithDeviceAuth` usando `local_auth`) em `apps/mobile/lib/features/patients/application/clinical_context_controller.dart`
- [X] T013 [P] [US2] Implementar `ClinicalContextBanner` (exibe "Modo Teste Livre" ou "Atendendo: [Nome]", botão de trava de tela e troca/saída bloqueada durante partida) em `apps/mobile/lib/features/patients/presentation/widgets/clinical_context_banner.dart`
- [X] T014 [US2] Implementar `ProfessionalShellPage` (4 abas: `Pacientes`, `Jogos`, `Progresso`, `Perfil`, banner fixo no topo e interceptação de troca de aba quando `isSessionLocked == true`) em `apps/mobile/lib/features/shell/presentation/pages/professional_shell_page.dart`
- [X] T015 [US2] Integrar `clinicalContextProvider` no `GameSessionController` / `GamesTab` (`apps/mobile/lib/features/games/`) para enviar `patientId` do contexto ativo ao iniciar/listar sessões e marcar `isGameInProgress` durante partidas
- [X] T016 [US2] Escrever testes do `ClinicalContextController` e da trava de sessão em `apps/mobile/test/features/patients/clinical_context_test.dart`

---

## Phase 5: User Story 3 - Carteira de Pacientes e Convites no Mobile (Priority: P2)

**Goal**: Listar/buscar/filtrar carteira, cadastrar paciente (convite padrão ou senha temporária), editar plano/jogos/meta semanal, confirmar (com revisão/correção de e-mail) e reenviar convites de pacientes criados pela IA.

**Independent Test**: Renderizar `PatientsTab` com paciente `PENDING_CONFIRMATION`, confirmar envio de convite e validar formulário de cadastro/edição.

- [X] T017 [US3] Implementar `PatientsRepository` (usando exclusivamente `PatientsClient` gerado) e `PatientsController` em `apps/mobile/lib/features/patients/data/patients_repository.dart` e `apps/mobile/lib/features/patients/application/patients_controller.dart`
- [X] T018 [US3] Implementar `PatientsTab` (busca por nome, filtro de pendência de ativação, `PatientCard` com badge de status, seleção de contexto e ações rápidas) e `ConfirmInviteSheet` (conferir/corrigir e-mail e confirmar envio) em `apps/mobile/lib/features/patients/presentation/`
- [X] T019 [US3] Implementar `PatientFormPage` (cadastro com convite padrão vs. senha temporária opcional, edição de dados, jogos liberados e meta semanal) em `apps/mobile/lib/features/patients/presentation/pages/patient_form_page.dart`
- [X] T020 [US3] Escrever testes de widget da carteira e confirmação de convite em `apps/mobile/test/features/patients/patients_tab_test.dart`

---

## Phase 6: User Story 4 - Progresso Clínico e Conexões de IA no Mobile (Priority: P2)

**Goal**: Exibir progresso do paciente ativo na aba `Progresso` (com atalho para selecionar paciente em Modo Teste) e conectar a tela "Conexões de IA" (usando client gerado + histórico de auditoria 90 dias) na aba `Perfil` para todos os perfis (`PROFISSIONAL`, `PACIENTE`, `AUTONOMO`).

**Independent Test**: Abrir `Perfil` → `Conexões de IA`, listar conexões, abrir histórico de 90 dias e revogar conexão; verificar `Progresso` no contexto de paciente vs. Modo Teste.

- [X] T021 [US4] Migrar `apps/mobile/lib/features/ai_connections/` para consumir exclusivamente o client gerado via OpenAPI, adicionar bottom sheet de histórico de auditoria (90 dias) e conectar rota `/conexoes-ia` na `ProfileTab` (`apps/mobile/lib/features/shell/presentation/tabs/profile_tab.dart`)
- [X] T022 [US4] Adaptar `ProgressTab` (`apps/mobile/lib/features/shell/presentation/tabs/progress_tab.dart`) para consultar histórico/métricas do `selectedPatient` quando `PROFISSIONAL` estiver atendendo paciente (e exibir atalho de seleção quando em Modo Teste)
- [X] T023 [US4] Escrever testes de widget para `AiConnectionsPage` (com histórico e revogação) em `apps/mobile/test/features/ai_connections/ai_connections_page_test.dart`

---

## Phase 7: Polish & Final Validation

- [X] T024 Executar validação completa: `pnpm --filter @fono/api test && pnpm --filter @fono/api typecheck`, `cd apps/mobile && flutter analyze && flutter test`, e conferir `quickstart.md`
