# Tasks: Login com Google e Acesso Rápido por Biometria no Aplicativo Mobile

**Input**: Design documents from `/specs/007-google-biometric-login/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/google-biometric-auth-api.md`, `quickstart.md`

**Tests**: Incluídos conforme o Princípio IV (Test-First e Qualidade Automatizada) da Constituição v2.4.0.

**Organization**: Tarefas organizadas por fase e por User Story (`US1` a `US4`) para implementação incremental e validação independente.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode ser executada em paralelo (arquivos distintos, sem dependência de tarefa incompleta)
- **[Story]**: User Story atendida (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Todos os caminhos são relativos à raiz do monorepo (`packages/shared/...`, `apps/api/...`, `apps/mobile/...`)

---

## Phase 1: Setup (Dependências e Permissões Nativas)

**Purpose**: Instalar pacotes de Google Sign-In, Biometria e Criptografia no Flutter e configurar permissões nativas Android/iOS.

- [X] T001 Adicionar dependências `google_sign_in: ^6.2.2`, `local_auth: ^2.3.0` e `cryptography: ^2.7.0` em `apps/mobile/pubspec.yaml` e executar `flutter pub get` em `apps/mobile/`
- [X] T002 [P] Adicionar `<uses-permission android:name="android.permission.USE_BIOMETRIC" />` em `apps/mobile/android/app/src/main/AndroidManifest.xml` e atualizar `MainActivity` para estender `FlutterFragmentActivity` em `apps/mobile/android/app/src/main/kotlin/com/fonogames/fono_mobile/MainActivity.kt` (ou caminho atual de `MainActivity.kt`)
- [X] T003 [P] Adicionar `NSFaceIDUsageDescription` em `apps/mobile/ios/Runner/Info.plist`

---

## Phase 2: Foundational (Contratos Compartilhados, Schema Prisma, Backend Biométrico e OpenAPI → Dart)

**Purpose**: Construir a fundação de contratos Zod, tabelas PostgreSQL, endpoints REST seguros no `apps/api` e regenerar o client Dart via `swagger_parser` antes de qualquer tela mobile.

**⚠️ CRITICAL**: Nenhuma User Story mobile deve iniciar antes da conclusão desta fase.

- [X] T004 Criar schemas Zod (`RegisterBiometricCredentialRequestSchema`, `BiometricCredentialResponseSchema`, `CreateBiometricChallengeRequestSchema`, `CreateBiometricChallengeResponseSchema`, `VerifyBiometricChallengeRequestSchema`, `VerifyBiometricChallengeResponseSchema`, com `publicKeySpki` 64..512 chars base64, `deviceLabel` 1..120 chars sanitizado, `platform` enum `ANDROID|IOS`) em `packages/shared/src/auth/biometric-auth.schema.ts` e re-exportar em `packages/shared/src/auth/index.ts`
- [X] T005 [P] Escrever testes unitários dos schemas biométricos (payloads válidos, sanitização XSS de `deviceLabel` e rejeição de strings inválidas) em `packages/shared/src/auth/biometric-auth.schema.test.ts`
- [X] T006 Adicionar enum `BiometricCredentialStatus` (`ACTIVE`, `REVOKED`) e models `UserBiometricCredential` (`user_biometric_credentials`) e `UserBiometricChallenge` (`user_biometric_challenges`) em `apps/api/prisma/schema.prisma`, gerar migration versionada via `prisma migrate dev --name add_biometric_credentials` e regenerar Prisma Client
- [X] T007 Adicionar método `createCustomToken(uid: string): Promise<string>` usando `this.getAuth().createCustomToken(uid)` em `apps/api/src/auth/firebase-admin.service.ts`
- [X] T008 Implementar `BiometricAuthService` em `apps/api/src/auth/biometric-auth.service.ts` com: validação de chave pública ECDSA P-256 (`node:crypto` `createPublicKey`), registro de credencial, geração de desafio efêmero (32 bytes Base64URL, TTL 120s), verificação anti-replay (marca `usedAt` atomicamente), verificação de assinatura ECDSA SHA-256 (`ieee-p1363`), checagem de usuário `ACTIVE` e `role in ['PACIENTE', 'AUTONOMO']`, emissão de Custom Token e soft-revoke filtrado por `userId` (anti-IDOR)
- [X] T009 [P] Escrever testes unitários de `BiometricAuthService` (par de chaves ECDSA P-256 real via `node:crypto`, sucesso completo, replay bloqueado, desafio expirado, assinatura inválida, conta `INACTIVE` retornando `403`, perfil `PROFISSIONAL` bloqueado e anti-IDOR no `revoke`) em `apps/api/src/auth/biometric-auth.service.spec.ts`
- [X] T010 Registrar DTOs Swagger (`createZodDto`) em `apps/api/src/openapi/dto/api.dto.ts`, expor os 4 endpoints (`POST /auth/biometric/register`, `POST /auth/biometric/challenge`, `POST /auth/biometric/verify`, `DELETE /auth/biometric/credentials/:credentialId`) com `@Throttle({ default: { limit: 10, ttl: 60000 } })` em `apps/api/src/auth/auth.controller.ts` e registrar `BiometricAuthService` em `apps/api/src/auth/auth.module.ts`
- [X] T011 [P] Escrever testes de integração HTTP (Supertest) validando status `201`/`200`/`204`, `401` em credencial revogada/desafio expirado e `403` para `ADMIN`/`PROFISSIONAL` em `apps/api/src/auth/biometric-auth-http.spec.ts`
- [X] T012 Executar pipeline oficial OpenAPI → Dart (`pnpm --filter @fono/shared build`, `pnpm openapi:generate`, `dart run swagger_parser` e `dart run build_runner build` em `apps/mobile/`) confirmando a geração dos métodos biométricos em `apps/mobile/lib/core/api/generated/auth/auth_client.dart`

**Checkpoint**: Backend seguro testado + `AuthClient` Dart gerado — User Stories mobile prontas para implementação.

---

## Phase 3: User Story 1 - Login com Conta Google (Mobile e Web) (Priority: P1) 🎯 MVP

**Goal**: Permitir que usuários entrem tocando em **"Continuar com Google"** (OpenID Connect → Firebase Auth → `POST /auth/sync`) tanto no aplicativo mobile (`apps/mobile`, bloqueando `ADMIN`/`PROFISSIONAL`) quanto na versão web (`apps/web`, preservando MFA obrigatório para `ADMIN`/`PROFISSIONAL`), criando conta `AUTONOMO` automaticamente para e-mails novos e tratando cancelamento sem erro.

**Independent Test**: Testar fluxo completo em `google_biometric_auth_controller_test.dart` e `google_biometric_pages_widget_test.dart` cobrindo conta Google existente (`PACIENTE`), conta nova (`AUTONOMO`), conta bloqueada (`PROFISSIONAL`/`ADMIN`), conta `INACTIVE` e cancelamento silencioso da janela Google.

### Tests for User Story 1 ⚠️

- [X] T013 [P] [US1] Estender fakes de autenticação (`FakeFirebaseAuthGateway`, `FakeAuthClient`) com suporte a Google Sign-In e endpoints biométricos em `apps/mobile/test/features/auth/auth_test_fakes.dart`
- [X] T014 [P] [US1] Escrever testes unitários de `AuthController.loginWithGoogle` (PACIENTE existente, AUTONOMO novo, PROFISSIONAL bloqueado em `AuthRoleBlocked`, cancelamento retornando sem erro) em `apps/mobile/test/features/auth/google_biometric_auth_controller_test.dart`

### Implementation for User Story 1

- [X] T015 [US1] Adicionar `signInWithGoogle()` (usando `GoogleSignIn` → `GoogleAuthProvider.credential` → `FirebaseAuth.signInWithCredential`, retornando `null` em cancelamento) e `signInWithCustomToken({required String customToken})` em `apps/mobile/lib/features/auth/data/firebase_auth_gateway.dart`
- [X] T016 [US1] Adicionar `signInWithGoogleAndSync()` em `apps/mobile/lib/features/auth/data/auth_repository.dart` (chamando `POST /auth/sync` com `role: SyncAuthRequestDtoRole.autonomo` para contas novas e mantendo validação de sessão) e mapear códigos de erro Google em `apps/mobile/lib/features/auth/domain/auth_error_mapper.dart`
- [X] T017 [US1] Adicionar método `loginWithGoogle()` em `apps/mobile/lib/features/auth/application/auth_controller.dart` reutilizando `_applySession` (bloqueando `ADMIN`/`PROFISSIONAL` e limpando credencial biométrica de eventual conta anterior no aparelho)
- [X] T018 [US1] Adicionar botão acessível **"Continuar com Google"** (alvo >= `48x48dp`, `Semantics`, tokens de `app_theme.dart`, estado de loading independente) na tela de login em `apps/mobile/lib/features/auth/presentation/pages/login_page.dart`
- [X] T018b [P] [US1] Implementar `signInWithGoogle()` (via `GoogleAuthProvider` + `signInWithPopup`, tratando `auth/popup-closed-by-user` como cancelamento silencioso) em `apps/web/src/features/auth/services/firebase-auth.service.ts`, expor `loginWithGoogle()` em `apps/web/src/features/auth/hooks/use-auth.tsx` e adicionar o botão **"Continuar com Google"** em `apps/web/src/features/auth/pages/login-page.tsx` com cobertura de testes em `apps/web/src/features/auth/pages/login-page.test.tsx`

**Checkpoint**: US1 completa e testável de forma independente (MVP de login com Google operacional).

---

## Phase 4: User Story 2 - Convite Pós-Login para Habilitar Acesso com Digital / Biometria (Priority: P1)

**Goal**: Logo após concluir qualquer login bem-sucedido no aplicativo mobile (Google ou e-mail/senha) em dispositivo compatível com biometria (e que ainda não habilitou nem recusou o convite), exibir um convite opcional (*"Ativar acesso rápido com digital?"* — **Ativar agora** / **Agora não**), registrando a chave pública ECDSA P-256 no servidor e guardando a chave privada no `flutter_secure_storage`.

**Independent Test**: Testar exibição do convite exclusivamente após login Google em dispositivo compatível, confirmação biométrica gerando chave e registrando no servidor, recusa gravando `dismissedUserId` (não voltando a exibir no próximo login) e ausência de convite em dispositivo incompatível.

### Tests for User Story 2 ⚠️

- [X] T019 [P] [US2] Adicionar testes unitários do convite pós-login (`pendingBiometricPrompt`, `enableBiometricLogin`, `dismissBiometricPrompt` e dispositivo sem biometria) em `apps/mobile/test/features/auth/google_biometric_auth_controller_test.dart`

### Implementation for User Story 2

- [X] T020 [P] [US2] Implementar `BiometricEnrollmentStorage` sobre `flutter_secure_storage` (armazenando `fono_biometric_enrollment` e `fono_biometric_prompt_dismissed_users`, zero `SharedPreferences`) em `apps/mobile/lib/core/security/biometric_enrollment_storage.dart`
- [X] T021 [P] [US2] Implementar `BiometricAuthGateway` abstraindo `local_auth` (`isBiometricAvailable`, `authenticate`) e criptografia ECDSA P-256 via `cryptography` (`generateKeyPair` retornando SPKI DER Base64 + chave privada Base64, e `signChallenge` retornando assinatura IEEE P1363 Base64) em `apps/mobile/lib/features/auth/data/biometric_auth_gateway.dart`
- [X] T022 [US2] Adicionar campo `pendingBiometricPrompt` em `AuthAuthenticated` (`apps/mobile/lib/features/auth/domain/auth_state.dart`) e implementar `enableBiometricLogin()` + `dismissBiometricPrompt()` em `apps/mobile/lib/features/auth/data/auth_repository.dart` e `apps/mobile/lib/features/auth/application/auth_controller.dart`
- [X] T023 [P] [US2] Criar diálogo/modal acolhedor `BiometricOptInDialog` (*"Ativar acesso rápido com digital?"*, explicação clara, botões **"Ativar agora"** e **"Agora não"**, tokens de `app_theme.dart` e `Semantics`) em `apps/mobile/lib/features/auth/presentation/widgets/biometric_opt_in_dialog.dart`
- [X] T024 [US2] Integrar disparo único do `BiometricOptInDialog` em `apps/mobile/lib/features/shell/presentation/pages/patient_shell_page.dart` quando `authState.pendingBiometricPrompt == true`, exibindo feedback visual de ativação bem-sucedida ou erro amigável

**Checkpoint**: US1 + US2 completas — após entrar com Google, o app convida e habilita o acesso por digital de forma segura.

---

## Phase 5: User Story 3 - Reentrada Rápida com Digital / Biometria em Sessões Futuras (Priority: P1)

**Goal**: Exibir o botão **"Entrar com digital"** na tela de login após logout ou expiração de 30 minutos quando houver credencial biométrica ativa no dispositivo, executando `local_auth` → `challenge` → assinatura ECDSA → `verify` → `signInWithCustomToken` e limpando o vínculo se o servidor recusar (`401`/`403`).

**Independent Test**: Testar em `google_biometric_auth_controller_test.dart` e `google_biometric_pages_widget_test.dart` a exibição do botão com e-mail da conta vinculada, sucesso da reentrada, cancelamento do prompt biométrico mantendo fallback para Google/senha e limpeza automática do vínculo quando o servidor retorna `401`/`403`.

### Tests for User Story 3 ⚠️

- [X] T025 [P] [US3] Adicionar testes unitários de `AuthController.loginWithBiometric` (sucesso completo via `challenge` → `verify` → `signInWithCustomToken`, cancelamento biométrico, erro de rede preservando vínculo local e `401`/`403` limpando vínculo local) em `apps/mobile/test/features/auth/google_biometric_auth_controller_test.dart`
- [X] T026 [P] [US3] Escrever testes de widget de `LoginPage` validando exibição de "Continuar com Google", exibição condicional de "Entrar com digital" com resumo da conta vinculada e fallback em cancelamento em `apps/mobile/test/features/auth/google_biometric_pages_widget_test.dart`

### Implementation for User Story 3

- [X] T027 [US3] Implementar `signInWithBiometric()` em `apps/mobile/lib/features/auth/data/auth_repository.dart` (executa `local_auth`, solicita `POST /auth/biometric/challenge`, assina com chave privada ECDSA P-256, envia `POST /auth/biometric/verify`, chama `signInWithCustomToken`, salva novo ID Token no cofre e atualiza atividade) e expor `loginWithBiometric()` + provider de `storedBiometricEnrollmentProvider` em `apps/mobile/lib/features/auth/application/auth_controller.dart`
- [X] T028 [US3] Atualizar `apps/mobile/lib/features/auth/presentation/pages/login_page.dart` para exibir em destaque o botão **"Entrar com digital"** (com nome/e-mail da conta vinculada) sempre que existir credencial biométrica ativa no dispositivo, mantendo logout seguro sem apagar a credencial biométrica da própria conta

**Checkpoint**: US1 + US2 + US3 completas — fluxo completo de Google + convite + reentrada por digital funcionando ponta a ponta.

---

## Phase 6: User Story 4 - Gerenciamento da Biometria na Aba Perfil (Priority: P2)

**Goal**: Permitir que o usuário ative ou desative o acesso rápido por digital a qualquer momento na aba **Perfil**, chamando `DELETE /auth/biometric/credentials/:credentialId` ao desativar e limpando o vínculo local.

**Independent Test**: Testar em `profile_biometric_widget_test.dart` o switch de "Acesso rápido com digital" na `ProfileTab`: oculto em aparelho sem biometria, ativação exigindo `local_auth` e desativação chamando `revokeBiometricCredential` e removendo o botão da tela de login.

### Tests for User Story 4 ⚠️

- [X] T029 [P] [US4] Escrever testes de widget da seção de segurança/biometria em `ProfileTab` (ativar, desativar com revogação remota e ocultação em dispositivo sem suporte) em `apps/mobile/test/features/shell/profile_biometric_widget_test.dart`

### Implementation for User Story 4

- [X] T030 [US4] Implementar `disableBiometricLogin()` em `apps/mobile/lib/features/auth/data/auth_repository.dart` e `apps/mobile/lib/features/auth/application/auth_controller.dart` chamando `DELETE /auth/biometric/credentials/:credentialId` e limpando o `BiometricEnrollmentStorage` local
- [X] T031 [US4] Adicionar card/seção de **"Acesso rápido com digital"** (Switch acessível >= `48x48dp`, `Semantics`, feedback visual de loading/sucesso/erro, exibido apenas quando o dispositivo suporta biometria) em `apps/mobile/lib/features/shell/presentation/tabs/profile_tab.dart`

**Checkpoint**: Todas as 4 User Stories (`US1`–`US4`) completas e independentemente testáveis.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Auditoria final de segurança, qualidade e validação completa nos workspaces afetados.

- [X] T032 Auditar logs do `apps/api` e código de `apps/mobile` garantindo que `customToken`, `idToken`, `signature` e `privateKey` nunca sejam logados nem salvos em `SharedPreferences`, e que não existam `Color(0xFF...)` fora de `app_theme.dart` nem menções a anúncios
- [X] T033 Executar suíte completa de validação: `pnpm --filter @fono/shared test`, `pnpm --filter @fono/api test`, `pnpm --filter @fono/api typecheck`, `flutter analyze` e `flutter test` em `apps/mobile/`, conferindo os cenários de `specs/007-google-biometric-login/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies
- **Phase 1 (Setup)**: Sem dependências — iniciar imediatamente (`T001`, com `T002` e `T003` em paralelo).
- **Phase 2 (Foundational)**: Pode iniciar `T004`–`T011` em paralelo com Phase 1; `T012` (OpenAPI → Dart) exige `T010` concluída e **BLOQUEIA** US1–US4 no mobile.
- **Phase 3 (US1 — Google Login, P1)**: Depende da Phase 2 (`T012`).
- **Phase 4 (US2 — Convite Biométrico, P1)**: Depende da Phase 2 e integra ao retorno de `loginWithGoogle` (US1).
- **Phase 5 (US3 — Reentrada com Digital, P1)**: Depende de `BiometricEnrollmentStorage` e `BiometricAuthGateway` (Phase 4).
- **Phase 6 (US4 — Aba Perfil, P2)**: Depende da Phase 4 (`enableBiometricLogin`), podendo rodar em paralelo com US3.
- **Phase 7 (Polish)**: Depende de todas as fases anteriores.

### Implementation Strategy
1. **MVP 1 (Phase 1 + Phase 2 + Phase 3)**: Login com Google operacional e seguro no app mobile.
2. **MVP 2 (Phase 4 + Phase 5)**: Convite pós-login Google + reentrada rápida por digital com validação criptográfica no servidor.
3. **Incremento Final (Phase 6 + Phase 7)**: Controle liga/desliga na aba Perfil + auditoria e validação ponta a ponta.
