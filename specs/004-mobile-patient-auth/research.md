# Research & Technical Decisions: `004-mobile-patient-auth`

**Date**: 2026-12-22 | **Feature**: Autenticação, Sessão Segura e Shell Inicial do Aplicativo Mobile

## 1. Provedor de Identidade no Flutter (`firebase_core` + `firebase_auth`)

- **Decision**: Utilizar os pacotes oficiais `firebase_core` e `firebase_auth` encapsulados por uma interface `FirebaseAuthGateway` em `lib/features/auth/data/firebase_auth_gateway.dart`, com suporte opcional a Firebase Auth Emulator via `--dart-define=FIREBASE_AUTH_EMULATOR_HOST=10.0.2.2:9099`.
- **Rationale**:
  - Garante compatibilidade nativa Android/iOS com o mesmo projeto Firebase usado no `apps/web` e validado pelo `firebase-admin` no `apps/api`.
  - Encapsular `FirebaseAuth` atrás de `FirebaseAuthGateway` permite 100% de cobertura em `flutter test` sem depender de credenciais reais nem rede externa.
  - Suporta `signInWithEmailAndPassword`, `updatePassword`, `sendPasswordResetEmail`, `sendEmailVerification`, `getIdToken(true)` e `signOut`.
- **Alternatives considered**:
  - *Chamar REST API do Identity Toolkit diretamente via Dio*: descartado porque exige reimplementar refresh de token e perde integração nativa futura com FCM (`firebase_messaging`).

## 2. Roteamento Declarativo e Guards de Sessão (`go_router`)

- **Decision**: Adicionar `go_router` integrado ao `AuthController` (Riverpod) via `refreshListenable` + `redirect`.
- **Rationale**:
  - Centraliza em um único lugar o bloqueio inegociável de rotas: usuários não autenticados, `ADMIN`/`PROFISSIONAL`, contas inativas, `VERIFY_EMAIL` e `CHANGE_PASSWORD` nunca conseguem acessar `/shell` mesmo por deep link ou botão Voltar do Android.
  - Prepara a navegação para deep links de notificações push na próxima spec (`005-mobile-goals-notifications`).
- **Alternatives considered**:
  - *Switch condicional direto no `MaterialApp.home`*: mais simples inicialmente, porém frágil para deep links de notificações e histórico de rotas de subtelas (ex: recuperação de senha).

## 3. Fonte Única de Verdade da API (`AuthClient` gerado do `openapi.json`)

- **Decision**: Consumir exclusivamente `Api` e `AuthClient` gerados em `lib/core/api/generated/auth/auth_client.dart` (`syncAuth`, `getAuthMe`, `confirmPasswordChanged`, `authControllerLogout`), sem criar DTOs manuais.
- **Rationale**:
  - Atende estritamente ao Princípio I da Constituição (v2.4.0) e ao FR-012.
  - Todos os contratos necessários (`SyncAuthRequestDto`, `AuthSessionResponseDto`, `AuthSessionResponseDtoUser`, `AuthSessionResponseDtoNextStep`, `AuthSessionResponseDtoUserRole`, `AuthSessionResponseDtoUserStatus`) já estão gerados e tipados em Dart.
- **Alternatives considered**:
  - *Models manuais com `Map<String, dynamic>`*: proibido pela Constituição e sujeito a *contract drift*.

## 4. Tratamento de Perfis Não Permitidos e MFA Opcional

- **Decision**:
  - **Perfis permitidos no mobile:** apenas `AuthSessionResponseDtoUserRole.paciente` e `AuthSessionResponseDtoUserRole.autonomo`.
  - Se `role` for `admin` ou `profissional`: limpar imediatamente `SecureSessionStorage`, chamar `FirebaseAuthGateway.signOut()` e exibir `RoleBlockedPage` com orientação clara para acessar pelo portal web.
  - Se `status != AuthSessionResponseDtoUserStatus.active`: revogar sessão local imediatamente e retornar ao login com aviso claro.
  - Se `nextStep` for `mfaSetup` ou `mfaVerify` (caso raro em que um `PACIENTE`/`AUTONOMO` ativou MFA opcional pela web): bloquear entrada no shell e exibir tela orientativa clara informando a pendência de verificação de dois fatores / acesso web, mantendo a porta segura (sem contornar MFA).
- **Rationale**: Cumpre 100% dos requisitos FR-003, SC-002 e a seção *Assumptions* da spec sem criar brecha de segurança nem acoplar UI de TOTP fora do escopo desta entrega.
- **Alternatives considered**:
  - *Implementar tela completa de setup/verify TOTP agora*: fora do escopo principal (MFA é opcional para pacientes/autônomos e obrigatório apenas para `ADMIN`/`PROFISSIONAL` que não usam o app).

## 5. Armazenamento Seguro e Timeout de 30 Minutos por Inatividade

- **Decision**:
  - Persistir em `flutter_secure_storage` (com `AndroidOptions(encryptedSharedPreferences: true)` / Keychain padrão iOS) apenas duas chaves: `fono_firebase_id_token` e `fono_last_activity_at_utc` (ISO-8601 UTC).
  - Implementar `InactivityTracker` monitorando eventos de toque global (`Listener` no root) e ciclo de vida do app (`WidgetsBindingObserver`: `resumed` / `paused`).
  - Ao detectar `DateTime.now().toUtc().difference(lastActivity) >= Duration(minutes: 30)` (tanto em execução quanto ao retomar do background), disparar logout local seguro (`SecureSessionStorage.clear()` + `FirebaseAuthGateway.signOut()`) e redirecionar ao login com aviso de sessão expirada por inatividade.
- **Rationale**: Cobre tanto o cenário de app aberto parado quanto o cenário comum no mobile em que o app fica em background por mais de 30 minutos (onde timers em memória do SO podem ser pausados).
- **Alternatives considered**:
  - *Apenas `Timer` em memória*: insuficiente no Android/iOS porque o SO suspende timers quando o app vai para background.

## 6. Regras de Validação de Senha e Mensagens Neutras

- **Decision**: Replicar em `auth_validators.dart` exatamente a política já estabelecida em `packages/shared/src/auth/auth.schema.ts`:
  - E-mail: trim + lowercase + formato válido (`<= 254` caracteres).
  - Nova senha (troca obrigatória): mínimo 8 caracteres, máximo 128, ao menos 1 letra maiúscula (`[A-Z]`), ao menos 1 letra minúscula (`[a-z]`), diferente da senha temporária atual e igual à confirmação.
  - Mensagens de erro em pt-BR acolhedoras e neutras (não revelar se e-mail existe no login ou na recuperação de senha; tratar `too-many-requests` / HTTP 429 orientando aguardar).
- **Rationale**: Garante consistência total entre Web, API e Mobile e evita rejeições evitáveis no servidor.
