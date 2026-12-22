---

description: "Lista de tarefas executáveis para 004-mobile-patient-auth (Flutter)"
---

# Tasks: Autenticação, Sessão Segura e Shell Inicial do Aplicativo Mobile

**Input**: Design documents from `/specs/004-mobile-patient-auth/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/mobile-auth-contracts.md`, `quickstart.md`

**Tests**: Incluídos conforme Constituição da FonoGames (Princípio IV — Test-First e Qualidade Automatizada) com `flutter test` e `flutter analyze`.

**Organization**: Tarefas agrupadas por fase e por User Story (US1–US4) para permitir implementação e validação independentes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[Story]**: User Story correspondente (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Todos os caminhos são relativos à raiz do repositório (`apps/mobile/...`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Adicionar dependências de autenticação/roteamento no `apps/mobile` e garantir contratos OpenAPI sincronizados.

- [x] T001 Sincronizar contratos da API executando `pnpm openapi:generate`, `dart run swagger_parser` e `dart run build_runner build` e confirmar os métodos `syncAuth`, `getAuthMe`, `confirmPasswordChanged` e `authControllerLogout` em `apps/mobile/lib/core/api/generated/auth/auth_client.dart`
- [x] T002 Adicionar dependências `firebase_core`, `firebase_auth` e `go_router` em `apps/mobile/pubspec.yaml` via `flutter pub add`
- [x] T003 [P] Criar bootstrap configurável do Firebase (lendo `FirebaseOptions` via `--dart-define` ou `google-services.json`/`GoogleService-Info.plist`, com suporte opcional a `--dart-define=FIREBASE_AUTH_EMULATOR_HOST` e erro diagnóstico claro quando credenciais estiverem ausentes em runtime real, mantendo `FirebaseAuthGateway` desacoplado para testes) em `apps/mobile/lib/core/config/firebase_bootstrap.dart`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Infraestrutura core de cofre seguro, timeout de inatividade, validação, mapeamento de erros, repositório e máquina de estados que bloqueia todas as User Stories.

**⚠️ CRITICAL**: Nenhuma User Story deve começar antes da conclusão desta fase.

- [x] T004 Criar `SecureSessionStorage` encapsulando `flutter_secure_storage` (Android `encryptedSharedPreferences: true`) apenas para as chaves `fono_firebase_id_token` e `fono_last_activity_at_utc` (ISO-8601 UTC), com métodos `saveToken`, `readToken`, `touchActivity`, `readLastActivityUtc` e `clear`, em `apps/mobile/lib/core/security/secure_session_storage.dart`
- [x] T005 [P] Atualizar `apps/mobile/lib/core/api/dio_client.dart` para consumir `SecureSessionStorage` no interceptor Bearer e criar providers Riverpod de `SecureSessionStorage`, `Dio`, `Api` e `AuthClient` em `apps/mobile/lib/core/api/api_providers.dart`
- [x] T006 [P] Implementar `InactivityTracker` (janela fixa de 30 minutos usando `DateTime.now().toUtc()`, suportando verificação em retomada de lifecycle e reset em interações) em `apps/mobile/lib/core/security/inactivity_tracker.dart`
- [x] T007 [P] Criar `MobileAuthState` (sealed classes: `AuthChecking`, `AuthNetworkError`, `AuthUnauthenticated`, `AuthRoleBlocked`, `AuthRequiresEmailVerification`, `AuthRequiresPasswordChange`, `AuthRequiresMfaUnsupported`, `AuthAuthenticated`) consumindo exclusivamente `AuthSessionResponseDto`, `AuthSessionResponseDtoUserRole`, `AuthSessionResponseDtoUserStatus` e `AuthSessionResponseDtoNextStep` em `apps/mobile/lib/features/auth/domain/auth_state.dart`
- [x] T008 [P] Implementar validadores de formulário em `apps/mobile/lib/features/auth/domain/auth_validators.dart` aplicando exatamente as restrições: e-mail obrigatório (`trim().toLowerCase()`, máximo `254` caracteres, formato válido), senha de login obrigatória (`1..128` caracteres) e nova senha (`8..128` caracteres, ao menos 1 letra maiúscula `[A-Z]`, ao menos 1 letra minúscula `[a-z]`, diferente da senha temporária e idêntica à confirmação)
- [x] T009 [P] Implementar `AuthErrorMapper` mapeando códigos Firebase (`invalid-credential`, `user-not-found`, `wrong-password`, `too-many-requests`, `user-disabled`, `network-request-failed`) e `DioException` (`401`, `403`, `429`, erro de rede/timeout) para mensagens acolhedoras e neutras em pt-BR (sem revelar existência de conta) em `apps/mobile/lib/features/auth/domain/auth_error_mapper.dart`
- [x] T010 [P] Criar interface `FirebaseAuthGateway` e implementação padrão sobre `FirebaseAuth` (`signInWithEmailAndPassword`, `getCurrentIdToken`, `updatePassword`, `sendPasswordResetEmail`, `sendEmailVerification`, `reloadCurrentUser`, `signOut`) em `apps/mobile/lib/features/auth/data/firebase_auth_gateway.dart`
- [x] T011 Implementar `AuthRepository` orquestrando `FirebaseAuthGateway`, `AuthClient` gerado e `SecureSessionStorage` (métodos `restoreSession`, `signInAndSync`, `changePasswordAndConfirm`, `resendEmailVerification`, `sendPasswordReset`, `logout`) em `apps/mobile/lib/features/auth/data/auth_repository.dart`
- [x] T012 Implementar `AuthController` (Riverpod Notifier) aplicando a tabela de transições de estado (bootstrap silencioso, checagem de timeout 30m, bloqueio de `ADMIN`/`PROFISSIONAL` e conta inativa, roteamento de `VERIFY_EMAIL`, `CHANGE_PASSWORD`, `MFA_*` e `READY`) em `apps/mobile/lib/features/auth/application/auth_controller.dart`
- [x] T013 Criar `AppRouter` com `go_router` e guards reativos ligados ao `AuthController` (impedindo acesso a `/shell` em qualquer estado diferente de `AuthAuthenticated`) em `apps/mobile/lib/app/app_router.dart` e integrar no `FonoGamesApp` em `apps/mobile/lib/main.dart`
- [x] T014 [P] Criar widget reutilizável `AuthFormCard` (consumindo apenas `Theme.of(context)` / `FonoTheme`, alvos >= `48x48dp`, `Semantics` e respeito a `MediaQuery.disableAnimations`) em `apps/mobile/lib/features/auth/presentation/widgets/auth_form_card.dart`

**Checkpoint**: Fundação pronta — agora cada User Story pode ser implementada e testada de forma independente.

---

## Phase 3: User Story 1 - Login de Paciente ou Usuário Autônomo no Aplicativo Mobile (Priority: P1) 🎯 MVP

**Goal**: Permitir login com e-mail e senha via Firebase + `POST /auth/sync`, persistência segura do token, reabertura silenciosa via `GET /auth/me` com tratamento de erro de rede/retry, e bloqueio de e-mail não verificado (FR-005).

**Independent Test**: Autenticar como `PACIENTE` (sem pendência) ou `AUTONOMO` ativo, validar persistência no cofre seguro, reabrir o app com revalidação silenciosa via `GET /auth/me`, validar erro de credenciais inválidas, erro de validação local e estado de erro de rede com retry.

### Tests for User Story 1

- [x] T015 [P] [US1] Criar testes unitários de validação de e-mail e senha (incluindo limites de 254 e 128 caracteres) em `apps/mobile/test/features/auth/auth_validators_test.dart`
- [x] T016 [P] [US1] Criar testes unitários de mapeamento neutro de erros Firebase/Dio em `apps/mobile/test/features/auth/auth_error_mapper_test.dart`
- [x] T017 [P] [US1] Criar testes unitários do `AuthController` para login válido (`PACIENTE` e `AUTONOMO`), reabertura silenciosa (`GET /auth/me`), erro de rede com retry, sincronização inicial interrompida (Firebase OK + falha de rede em `POST /auth/sync` + retry idempotente bem-sucedido) e bloqueio `VERIFY_EMAIL` em `apps/mobile/test/features/auth/auth_controller_test.dart`

### Implementation for User Story 1

- [x] T018 [P] [US1] Implementar `SplashAuthPage` exibindo carregamento acessível durante `AuthChecking` e estado de erro acolhedor com botões **Tentar novamente** e **Sair / Trocar conta** durante `AuthNetworkError` em `apps/mobile/lib/features/auth/presentation/pages/splash_auth_page.dart`
- [x] T019 [P] [US1] Implementar `LoginPage` com campos de e-mail e senha (toggle mostrar/ocultar senha, validação local antes do envio, desabilitação durante loading, exibição de avisos/erros neutros e link para recuperação de senha) em `apps/mobile/lib/features/auth/presentation/pages/login_page.dart`
- [x] T020 [P] [US1] Implementar `VerifyEmailPage` bloqueando acesso ao shell para `AuthRequiresEmailVerification`, com botões **Reenviar e-mail de confirmação**, **Já confirmei meu e-mail** (recarrega usuário + `GET /auth/me`) e **Sair** em `apps/mobile/lib/features/auth/presentation/pages/verify_email_page.dart`
- [x] T021 [US1] Conectar `/splash`, `/login` e `/verify-email` ao `AppRouter` em `apps/mobile/lib/app/app_router.dart` e criar testes de widget cobrindo US1 em `apps/mobile/test/features/auth/auth_pages_widget_test.dart`

**Checkpoint**: User Story 1 (MVP) funcional e testável de forma independente.

---

## Phase 4: User Story 2 - Troca Obrigatória de Senha no Primeiro Acesso de Paciente (Priority: P1)

**Goal**: Bloquear entrada no shell quando `mustChangePassword == true` ou `nextStep == changePassword`, guiando o paciente a definir nova senha válida no Firebase e confirmar em `POST /auth/password-changed`.

**Independent Test**: Autenticar `PACIENTE` com `mustChangePassword = true`, verificar bloqueio do shell inclusive após reinício do app, rejeitar senha fraca ou igual à temporária e confirmar liberação ao shell somente após conclusão de `POST /auth/password-changed`.

### Tests for User Story 2

- [x] T022 [P] [US2] Adicionar testes unitários no `AuthController` para bloqueio `AuthRequiresPasswordChange`, atualização de senha + `POST /auth/password-changed` e persistência do bloqueio na reabertura em `apps/mobile/test/features/auth/auth_controller_test.dart`

### Implementation for User Story 2

- [x] T023 [US2] Implementar `ForceChangePasswordPage` com campos de senha temporária atual, nova senha, confirmação de nova senha, checklist visual das regras (`>= 8` caracteres, 1 maiúscula, 1 minúscula, diferente da atual), botão **Salvar nova senha** (desabilitado durante envio) e opção **Sair** em `apps/mobile/lib/features/auth/presentation/pages/force_change_password_page.dart`
- [x] T024 [US2] Registrar rota `/change-password` e guard de bloqueio estrito no `AppRouter` em `apps/mobile/lib/app/app_router.dart` e adicionar testes de widget do fluxo de troca obrigatória em `apps/mobile/test/features/auth/auth_pages_widget_test.dart`

**Checkpoint**: User Stories 1 e 2 funcionais e testáveis de forma independente.

---

## Phase 5: User Story 3 - Restrição de Perfis Permitidos no Aplicativo Mobile (Priority: P1)

**Goal**: Impedir entrada de `ADMIN`, `PROFISSIONAL` e contas inativas no aplicativo mobile, limpando imediatamente credenciais do cofre seguro e orientando acesso pelo portal web.

**Independent Test**: Autenticar conta `ADMIN` ou `PROFISSIONAL` (e simular conta inativada na reabertura), verificar limpeza imediata de `SecureSessionStorage`, chamada de `signOut` e exibição da tela orientativa sem jamais renderizar o shell inicial.

### Tests for User Story 3

- [x] T025 [P] [US3] Adicionar testes unitários no `AuthController` validando bloqueio imediato e limpeza de `SecureSessionStorage` para `ADMIN`, `PROFISSIONAL`, `status != active`, `401` revogado e `AuthRequiresMfaUnsupported` em `apps/mobile/test/features/auth/auth_controller_test.dart`

### Implementation for User Story 3

- [x] T026 [US3] Implementar `RoleBlockedPage` exibindo aviso claro para perfis `ADMIN`/`PROFISSIONAL` (direcionando ao portal web) e para pendência de MFA opcional, com botão acessível **Voltar para o login** em `apps/mobile/lib/features/auth/presentation/pages/role_blocked_page.dart`
- [x] T027 [US3] Conectar rota `/role-blocked` no `AppRouter` em `apps/mobile/lib/app/app_router.dart` e adicionar testes de widget cobrindo bloqueio de perfil em `apps/mobile/test/features/auth/auth_pages_widget_test.dart`

**Checkpoint**: Todos os requisitos de segurança P1 (US1, US2 e US3) estão completos e testados.

---

## Phase 6: User Story 4 - Shell Inicial do Usuário, Recuperação de Senha e Logout Seguro (Priority: P2)

**Goal**: Entregar shell inicial com saudação personalizada e 3 abas (**Jogos**, **Progresso**, **Perfil**), fluxo de recuperação de senha neutra, logout manual seguro e encerramento automático após 30 minutos de inatividade.

**Independent Test**: Entrar no shell autenticado, alternar entre as abas **Jogos**, **Progresso** e **Perfil**, verificar ausência total de anúncios, acionar **Sair** (limpando cofre), testar recuperação de senha com confirmação neutra e validar expiração automática após 30 minutos de inatividade.

### Tests for User Story 4

- [x] T028 [P] [US4] Criar testes unitários do `InactivityTracker` (janela < 30m mantém sessão; janela >= 30m e retorno de background disparam expiração) em `apps/mobile/test/features/auth/inactivity_tracker_test.dart`
- [x] T029 [P] [US4] Criar testes de widget para `PatientShellPage` (saudação pelo nome, 3 abas Jogos/Progresso/Perfil, estados vazios acolhedores, botão Sair e zero textos de anúncios) em `apps/mobile/test/features/shell/patient_shell_widget_test.dart`

### Implementation for User Story 4

- [x] T030 [P] [US4] Implementar `ForgotPasswordPage` com validação de e-mail, disparo via `AuthController.sendPasswordReset` e confirmação neutra sem revelar existência da conta em `apps/mobile/lib/features/auth/presentation/pages/forgot_password_page.dart`
- [x] T031 [P] [US4] Implementar abas do shell inicial (`GamesTab` com saudação pelo nome e estado vazio acolhedor pronto para o catálogo, `ProgressTab` com estado vazio acolhedor pronto para metas/ofensiva, e `ProfileTab` com dados do perfil, modo de uso Paciente/Autônomo e botão **Sair**) em `apps/mobile/lib/features/shell/presentation/tabs/games_tab.dart`, `apps/mobile/lib/features/shell/presentation/tabs/progress_tab.dart` e `apps/mobile/lib/features/shell/presentation/tabs/profile_tab.dart`
- [x] T032 [US4] Implementar `PatientShellPage` com `NavigationBar` acessível (`Jogos`, `Progresso`, `Perfil`) em `apps/mobile/lib/features/shell/presentation/pages/patient_shell_page.dart`
- [x] T033 [US4] Conectar `/forgot-password` e `/shell` no `AppRouter` em `apps/mobile/lib/app/app_router.dart`, integrar `InactivityTracker` (30 minutos via `Listener` global + `WidgetsBindingObserver`) no root `FonoGamesApp` em `apps/mobile/lib/main.dart` para cobrir todas as rotas com sessão ativa (`/shell`, `/change-password`, `/verify-email`) e atualizar `apps/mobile/test/widget_test.dart` para refletir o novo boot autenticado com `ProviderScope`

**Checkpoint**: Todas as 4 User Stories (US1–US4) implementadas e testadas independentemente.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Auditoria final de conformidade com a Constituição, acessibilidade, quality gate Flutter e validação ponta a ponta.

- [x] T034 [P] Auditar todo `apps/mobile/lib/features/` e `apps/mobile/lib/app/` garantindo zero `Color(0xFF...)` hardcoded fora de `apps/mobile/lib/core/theme/app_theme.dart`, zero DTOs manuais fora de `apps/mobile/lib/core/api/generated/`, zero logs com tokens/senhas e zero menções a anúncios
- [x] T035 [P] Revisar acessibilidade em todas as telas (`Semantics`, alvos de toque >= `48x48dp`, contraste WCAG AA e respeito a `MediaQuery.disableAnimations`) em `apps/mobile/lib/features/auth/presentation/` e `apps/mobile/lib/features/shell/presentation/`
- [x] T036 Executar quality gate completo (`flutter analyze` e `flutter test`) em `apps/mobile` e validar os cenários de `specs/004-mobile-patient-auth/quickstart.md` no emulador Android (`Pixel_6`)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup):** Sem dependências — inicia imediatamente.
- **Phase 2 (Foundational):** Depende da Phase 1 — **BLOQUEIA** todas as User Stories.
- **Phase 3 (US1 — P1 🎯 MVP):** Depende da Phase 2.
- **Phase 4 (US2 — P1):** Depende da Phase 2 (e compartilha `AppRouter`/`AuthController`).
- **Phase 5 (US3 — P1):** Depende da Phase 2 (e compartilha `AppRouter`/`AuthController`).
- **Phase 6 (US4 — P2):** Depende da Phase 2 (e recebe usuários autenticados de US1/US2).
- **Phase 7 (Polish):** Depende da conclusão de todas as User Stories.

### Parallel Opportunities

- **Phase 2:** T005, T006, T007, T008, T009, T010 e T014 podem ser executadas em paralelo após T004.
- **US1:** T015, T016 e T017 (testes) em paralelo; T018, T019 e T020 (páginas) em paralelo.
- **US4:** T028 e T029 (testes) em paralelo; T030 e T031 (ForgotPassword + abas do shell) em paralelo.
- **Polish:** T034 e T035 em paralelo antes do quality gate T036.

---

## Parallel Example: User Story 1

```text
# Testes em paralelo (US1):
T015 [P] [US1] apps/mobile/test/features/auth/auth_validators_test.dart
T016 [P] [US1] apps/mobile/test/features/auth/auth_error_mapper_test.dart
T017 [P] [US1] apps/mobile/test/features/auth/auth_controller_test.dart

# Telas em paralelo (US1):
T018 [P] [US1] apps/mobile/lib/features/auth/presentation/pages/splash_auth_page.dart
T019 [P] [US1] apps/mobile/lib/features/auth/presentation/pages/login_page.dart
T020 [P] [US1] apps/mobile/lib/features/auth/presentation/pages/verify_email_page.dart
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Concluir Phase 1 (Setup) + Phase 2 (Foundational).
2. Concluir Phase 3 (US1 — Login + `POST /auth/sync` + `GET /auth/me` + cofre seguro + `VerifyEmailPage`).
3. **Parar e validar** US1 com `flutter analyze` e `flutter test`.

### Incremental Delivery

1. Setup + Foundational → base segura pronta.
2. US1 (MVP) → login e reabertura silenciosa funcionando.
3. US2 → troca obrigatória de senha no primeiro acesso de pacientes.
4. US3 → bloqueio rígido de `ADMIN`/`PROFISSIONAL` e contas inativas.
5. US4 → shell inicial (Jogos, Progresso, Perfil), recuperação de senha, logout seguro e timeout de 30 minutos.
6. Polish → auditoria final de Constituição + validação no emulador Android (`Pixel_6`).
