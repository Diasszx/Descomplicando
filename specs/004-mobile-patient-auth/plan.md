# Implementation Plan: Autenticação, Sessão Segura e Shell Inicial do Aplicativo Mobile

**Branch**: `004-mobile-patient-auth` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-mobile-patient-auth/spec.md`

## Summary

Implementar no aplicativo Flutter (`apps/mobile`) o fluxo completo de autenticação e sessão segura para usuários `PACIENTE` e `AUTONOMO`: login com Firebase Authentication (`firebase_core` + `firebase_auth`), sincronização idempotente com o PostgreSQL via `POST /auth/sync` e revalidação via `GET /auth/me` usando exclusivamente o `AuthClient` gerado a partir de `apps/api/openapi.json`, bloqueio rigoroso de perfis `ADMIN`/`PROFISSIONAL` e contas inativas, fluxo obrigatório de troca de senha no primeiro acesso (`mustChangePassword` → `POST /auth/password-changed`), bloqueio/reenvio de verificação de e-mail (`VERIFY_EMAIL`), recuperação de senha via e-mail, armazenamento criptografado do token e timestamp de atividade em `flutter_secure_storage`, timeout automático de 30 minutos por inatividade, logout seguro (`POST /auth/logout` + limpeza local) e shell inicial com abas (**Jogos**, **Progresso** e **Perfil**).

## Technical Context

**Language/Version**: Dart 3.13.2 / Flutter 3.47.2 (channel stable)

**Primary Dependencies**: `flutter_riverpod` (^3.5.0), `dio` (^5.11.1), `retrofit` (^4.10.0), `json_annotation` (^4.12.0), `flutter_secure_storage` (^11.2.0), `firebase_core`, `firebase_auth`, `go_router` (navegação declarativa com guards reativos de sessão). Dev/Codegen: `swagger_parser` (^2.5.0), `build_runner`, `json_serializable`, `retrofit_generator`, `flutter_lints`.

**Storage**: Cofre seguro do sistema operacional via `flutter_secure_storage` (Android Keystore / iOS Keychain) para `fono_firebase_id_token` e `fono_last_activity_at_utc`. Proibido gravar tokens, senhas ou dados clínicos em `SharedPreferences` ou logs.

**Testing**: `flutter test` (testes unitários de validadores, máquina de estados/controller de sessão, timeout de 30 minutos, bloqueio de roles e testes de widget das telas de login, troca obrigatória de senha, bloqueio de perfil e shell inicial com fakes/mocks de Firebase Auth e `AuthClient`). `flutter analyze` como quality gate estático.

**Target Platform**: Android (API 24+ / SDK 36.0.0) e iOS (15+). Validação local em emulador Android (`Pixel_6` / `emulator-5554`) apontando para `http://10.0.2.2:3000` por padrão (`--dart-define=API_BASE_URL`).

**Project Type**: Mobile app (`apps/mobile`) integrado ao monorepo Turborepo/pnpm (`apps/api` + `packages/shared`) via contrato `apps/api/openapi.json`.

**Performance Goals**: Login completo + sincronização e entrada no shell inicial em `< 5s` em conexão móvel normal (SC-001); transições fluidas a 60fps respeitando `MediaQuery.disableAnimations`.

**Constraints**: Zero DTOs manuais em Dart (consumir apenas `lib/core/api/generated/`); zero `Color(0xFF...)` hardcoded fora de `lib/core/theme/app_theme.dart`; acessibilidade nativa (`Semantics`, alvos >= `48x48dp`); zero anúncios ou menções a "sem anúncios"; nenhuma alteração destrutiva no backend/banco.

**Scale/Scope**: 1 feature de autenticação (`features/auth`) + 1 shell navegável inicial (`features/shell`) com 3 abas (**Jogos**, **Progresso**, **Perfil**), cobrindo 4 User Stories (3 P1 + 1 P2) e 12 Functional Requirements (FR-001 a FR-012).

## Constitution Check

*GATE: Evaluated pre-design and re-verified post-design against `.specify/memory/constitution.md` (v2.4.0).*

- **Princípio I (Monorepo e Contratos Compartilhados):** PASS — `apps/mobile` consome exclusivamente `Api` / `AuthClient` e DTOs gerados em `lib/core/api/generated/` a partir de `apps/api/openapi.json` (`pnpm openapi:generate` → `dart run swagger_parser` → `dart run build_runner build`). Nenhum DTO manual em Dart.
- **Princípio II (Tipagem Estrita):** PASS — Dart null-safety estrito, zero `dynamic` desnecessário fora da camada gerada, estados modelados com sealed classes tipadas.
- **Princípio III (Segurança em Profundidade, PMP e Sessão):** PASS — Firebase atua exclusivamente como provedor de identidade; PostgreSQL (`POST /auth/sync` e `GET /auth/me`) é a única fonte de verdade de `role`, `status`, `mustChangePassword` e `nextStep`; `ADMIN` e `PROFISSIONAL` bloqueados no mobile com limpeza imediata do cofre; timeout de 30 minutos por inatividade; tokens persistidos apenas em `flutter_secure_storage`; zero log de senhas ou Bearer tokens.
- **Princípio IV (Test-First e Qualidade Automatizada):** PASS — Testes unitários e de widget para cada User Story (US1–US4) + `flutter analyze` + `flutter test` alinhados ao `.github/workflows/ci.yml`.
- **Princípio V (Feature-based, Identidade Visual e Zero Anúncios):** PASS — Estrutura `lib/features/auth/` e `lib/features/shell/`, consumo exclusivo de `FonoColors` / `FonoTheme` em `lib/core/theme/app_theme.dart`, estados Loading/Empty/Error explícitos, acessibilidade (`Semantics`, >= `48x48dp`, `disableAnimations`) e zero anúncios.
- **Princípio VI & VII (Database e Observabilidade):** PASS — Reutiliza integralmente os endpoints existentes de `002-firebase-auth-login` sem migrations destrutivas nem alteração de schema no PostgreSQL.

## Project Structure

### Documentation (this feature)

```text
specs/004-mobile-patient-auth/
├── plan.md                        # Este arquivo
├── research.md                    # Decisões técnicas e alternativas avaliadas
├── data-model.md                  # Máquina de estados, entidades de sessão e regras de validação
├── quickstart.md                  # Guia de validação ponta a ponta no Android/emulador
├── contracts/
│   └── mobile-auth-contracts.md   # Contratos OpenAPI (AuthClient), Firebase SDK e mapa de erros
└── tasks.md                       # Lista de tarefas executáveis (/speckit-tasks)
```

### Source Code (repository root)

```text
apps/mobile/
├── pubspec.yaml
├── lib/
│   ├── main.dart
│   ├── app/
│   │   └── app_router.dart                          # Roteamento declarativo (go_router) com guards de sessão
│   ├── core/
│   │   ├── api/
│   │   │   ├── dio_client.dart                      # Dio + interceptor Bearer + 401/erro handler
│   │   │   ├── api_providers.dart                   # Providers Riverpod de Dio, Api e AuthClient
│   │   │   └── generated/                           # Gerado via swagger_parser (NÃO editar à mão)
│   │   ├── config/
│   │   │   └── firebase_bootstrap.dart              # Inicialização segura do Firebase + suporte a Auth Emulator
│   │   ├── security/
│   │   │   ├── secure_session_storage.dart          # Wrapper tipado de flutter_secure_storage (token + lastActivity)
│   │   │   └── inactivity_tracker.dart              # Controle de timeout de 30 minutos (lifecycle + toques)
│   │   └── theme/
│   │       └── app_theme.dart                       # Tokens semânticos oficiais da FonoGames
│   └── features/
│       ├── auth/
│       │   ├── domain/
│       │   │   ├── auth_state.dart                  # Sealed classes do estado de autenticação mobile
│       │   │   ├── auth_validators.dart             # Validadores (e-mail, senha >=8 + maiúscula + minúscula)
│       │   │   └── auth_error_mapper.dart           # Mapeamento de erros Firebase/Dio -> mensagens pt-BR neutras
│       │   ├── data/
│       │   │   ├── firebase_auth_gateway.dart       # Abstração testável sobre firebase_auth
│       │   │   └── auth_repository.dart             # Orquestra FirebaseAuthGateway + AuthClient + SecureSessionStorage
│       │   ├── application/
│       │   │   └── auth_controller.dart             # Riverpod Notifier (bootstrap, login, troca senha, logout, timeout)
│       │   └── presentation/
│       │       ├── pages/
│       │       │   ├── splash_auth_page.dart        # Tela de validação silenciosa na reabertura + erro/retry
│       │       │   ├── login_page.dart              # Tela de login (US1) + link recuperar senha
│       │       │   ├── forgot_password_page.dart    # Fluxo de recuperação neutra (US4)
│       │       │   ├── force_change_password_page.dart # Fluxo obrigatório mustChangePassword (US2)
│       │       │   ├── verify_email_page.dart       # Bloqueio + reenvio de e-mail não verificado (FR-005)
│       │       │   └── role_blocked_page.dart       # Aviso orientativo para ADMIN/PROFISSIONAL (US3)
│       │       └── widgets/
│       │           └── auth_form_card.dart          # Container acessível reutilizável para formulários de auth
│       └── shell/
│           └── presentation/
│               ├── pages/
│               │   └── patient_shell_page.dart      # Shell com NavigationBar (Jogos, Progresso, Perfil)
│               └── tabs/
│                   ├── games_tab.dart               # Saudação + estado vazio acolhedor pronto para catálogo
│                   ├── progress_tab.dart            # Estado vazio acolhedor pronto para metas/evolução
│                   └── profile_tab.dart             # Dados do usuário, modo de uso e botão Sair seguro
└── test/
    ├── widget_test.dart
    └── features/
        ├── auth/
        │   ├── auth_validators_test.dart
        │   ├── auth_error_mapper_test.dart
        │   ├── inactivity_tracker_test.dart
        │   ├── auth_controller_test.dart
        │   └── auth_pages_widget_test.dart
        └── shell/
            └── patient_shell_widget_test.dart
```

**Structure Decision**: Adotamos arquitetura *feature-based* em `apps/mobile/lib/features/{auth,shell}` com separação limpa em camadas (`domain`, `data`, `application`, `presentation`), espelhando a organização já consolidada em `apps/web/src/features/` e atendendo integralmente ao guardrail do `/fono-flutter-specialist`. O consumo da API é 100% isolado nos clients gerados em `lib/core/api/generated/`.

## Complexity Tracking

Nenhuma violação à Constituição da FonoGames identificada.
