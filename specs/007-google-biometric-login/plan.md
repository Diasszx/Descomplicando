# Implementation Plan: Login com Google e Acesso Rápido por Biometria no Aplicativo Mobile

**Branch**: `007-google-biometric-login` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/007-google-biometric-login/spec.md`

## Summary

Implementar autenticação federada com **Google (OpenID Connect)** via `google_sign_in` + `firebase_auth` no mobile e `GoogleAuthProvider` + `signInWithPopup` no web (`apps/web`), além de **acesso rápido por digital/biometria** no mobile usando protocolo **Challenge-Response Assimétrico (ECDSA P-256 / SHA-256)** + **Firebase Custom Token** emitido pelo `apps/api` após validação no PostgreSQL. Após qualquer login bem-sucedido no mobile (Google ou e-mail/senha) em dispositivo compatível, o aplicativo pergunta de forma opcional se o usuário deseja habilitar o acesso rápido por digital; uma vez habilitado, a tela de login exibe **"Entrar com digital"** após logout ou expiração por inatividade (30 min), e a aba **Perfil** permite ativar/desativar e revogar o vínculo a qualquer momento.

## Technical Context

**Language/Version**:
- Backend & Shared: TypeScript estrito (Node.js 22+)
- Mobile: Dart `^3.13.2` / Flutter (channel stable)

**Primary Dependencies**:
- `packages/shared`: `zod` (schemas de registro, desafio e verificação biométrica)
- `apps/api`: NestJS, Prisma ORM, `nestjs-zod`, `@nestjs/swagger`, `@nestjs/throttler`, `firebase-admin` (`createCustomToken`), `node:crypto` (verificação ECDSA P-256 nativa — zero libs extras de criptografia)
- `apps/mobile`: `firebase_auth`, `flutter_riverpod`, `flutter_secure_storage`, `go_router`, `dio`/`retrofit`/`swagger_parser` + novas dependências: `google_sign_in ^6.2.2`, `local_auth ^2.3.0`, `cryptography ^2.7.0`

**Storage**:
- PostgreSQL (Prisma Migrate): novas tabelas `user_biometric_credentials` (chave pública SPKI + soft revoke) e `user_biometric_challenges` (nonces efêmeros anti-replay com TTL 2 min).
- Mobile: `flutter_secure_storage` exclusivamente (nunca `SharedPreferences`) para chave privada ECDSA P-256, metadados mínimos da conta vinculada e flag de recusa do convite.

**Testing**:
- `packages/shared`: Vitest (schemas Zod de biometria)
- `apps/api`: Vitest + Supertest (testes unitários de `BiometricAuthService` com geração/verificação real de chaves ECDSA P-256, anti-replay, expiração, `403` para `ADMIN`/`PROFISSIONAL` e conta inativa, prevenção de IDOR no `DELETE`)
- `apps/mobile`: `flutter analyze` + `flutter test` (testes unitários e de widget com fakes para Google Sign-In, `local_auth` e criptografia ECDSA)

**Target Platform**: Android (API 24+, `FragmentActivity` configurada para `local_auth`) e iOS (14+, `NSFaceIDUsageDescription` no `Info.plist`) + Backend API Linux/Node.js.

**Project Type**: Full-stack monorepo (`packages/shared` + `apps/api` + `apps/mobile`).

**Performance Goals**:
- Login com Google completo em `< 30s` (SC-001).
- Reentrada com digital em `< 5s` (SC-003).

**Constraints**:
- OpenAPI → Dart obrigatório (`pnpm openapi:generate` → `dart run swagger_parser` → `dart run build_runner build`); zero DTOs manuais em Dart.
- Rate limit estrito (`10 req/min`) em todos os novos endpoints `/auth/biometric/*`.
- Chave privada ECDSA P-256 nunca sai do dispositivo e nunca é registrada em logs.
- Zero `Color(0xFF...)` fora de `apps/web/src/features/auth/
├── services/firebase-auth.service.ts           # + signInWithGoogle() via GoogleAuthProvider + signInWithPopup
├── hooks/use-auth.tsx                          # + loginWithGoogle() chamando POST /auth/sync (role AUTONOMO para novos)
└── pages/
    ├── login-page.tsx                          # + botão "Continuar com Google" (respeitando MFA para ADMIN/PROFISSIONAL)
    └── login-page.test.tsx                     # + testes do botão "Continuar com Google" e cancelamento

apps/mobile/lib/core/theme/app_theme.dart`; alvos >= `48x48dp` e `Semantics` em todos os novos botões/diálogos.

**Scale/Scope**: 4 novos endpoints REST em `apps/api`, 1 migration Prisma (2 tabelas + 1 enum), 1 pacote de schemas Zod em `packages/shared`, regeneração do `AuthClient` Dart e atualização das telas de Login, Shell (convite pós-login) e Perfil no `apps/mobile`.

## Constitution Check

*GATE: Evaluated before Phase 0 research and re-checked after Phase 1 design.*

| Princípio Constitucional (v2.4.0) | Status | Evidência de Conformidade |
| :--- | :---: | :--- |
| **I. Monorepo e Contratos Compartilhados** | ✅ PASS | Schemas Zod em `packages/shared` → `createZodDto` no `apps/api` → `openapi.json` → `swagger_parser` em `apps/web/src/features/auth/
├── services/firebase-auth.service.ts           # + signInWithGoogle() via GoogleAuthProvider + signInWithPopup
├── hooks/use-auth.tsx                          # + loginWithGoogle() chamando POST /auth/sync (role AUTONOMO para novos)
└── pages/
    ├── login-page.tsx                          # + botão "Continuar com Google" (respeitando MFA para ADMIN/PROFISSIONAL)
    └── login-page.test.tsx                     # + testes do botão "Continuar com Google" e cancelamento

apps/mobile/lib/core/api/generated/auth/`. Zero DTOs manuais. |
| **II. Tipagem Estrita (Zero-Any)** | ✅ PASS | Todos os payloads e serviços tipados com `z.infer` no backend/shared e DTOs gerados no Dart. |
| **III. Segurança em Profundidade e Menor Privilégio** | ✅ PASS | Chave privada apenas no `flutter_secure_storage`; servidor valida assinatura ECDSA P-256 + nonce de uso único (TTL 2 min) + status `ACTIVE` + role `PACIENTE`/`AUTONOMO` antes de emitir Custom Token; `@Throttle(10/min)` em todas as rotas; `DELETE` filtra por `userId` do `@CurrentUser()` (anti-IDOR); timeout de 30 min preservado. |
| **IV. Test-First e Qualidade Automatizada (CI/CD)** | ✅ PASS | Testes Vitest/Supertest (incluindo `401`/`403` e anti-replay) + `flutter analyze` + `flutter test` + validação de migration Prisma. |
| **V. Design System Canônico, Acessibilidade e Zero Anúncios** | ✅ PASS | Botões "Continuar com Google", "Entrar com digital", modal de convite e switch na `ProfileTab` usam apenas tokens de `app_theme.dart`, alvos >= `48x48dp`, `Semantics` e zero menções a anúncios. |
| **VI. Banco de Dados Relacional e Migrations Controladas** | ✅ PASS | Migration versionada via Prisma Migrate adicionando `user_biometric_credentials` e `user_biometric_challenges` sem comandos destrutivos; revogação via `status = REVOKED` + `revokedAt` (soft revoke). |
| **VII. Observabilidade e Privacidade** | ✅ PASS | Logs estruturados nunca registram `customToken`, `idToken`, `signature` ou `privateKey`. |

**Gate Result (Post-Design)**: ✅ APROVADO sem violações.

## Project Structure

### Documentation (this feature)

```text
specs/007-google-biometric-login/
├── spec.md                                     # Especificação funcional
├── checklists/
│   └── requirements.md                         # Checklist de qualidade (16/16 PASS)
├── plan.md                                     # Este documento
├── research.md                                 # Decisões técnicas (Google OIDC + ECDSA P-256 + Custom Token)
├── data-model.md                               # Tabelas Prisma, Zod e cofre local seguro
├── contracts/
│   └── google-biometric-auth-api.md            # Contratos REST + abstrações mobile
├── quickstart.md                               # Roteiro de validação ponta a ponta
└── tasks.md                                    # Lista executável de tarefas (/speckit-tasks)
```

### Source Code (repository root)

```text
packages/shared/src/auth/
├── biometric-auth.schema.ts                    # Schemas Zod de registro, challenge e verify biométrico
├── biometric-auth.schema.test.ts               # Testes unitários dos schemas Zod
└── index.ts                                    # Re-export dos novos schemas

apps/api/
├── prisma/
│   ├── schema.prisma                           # + BiometricCredentialStatus, UserBiometricCredential, UserBiometricChallenge
│   └── migrations/<timestamp>_add_biometric_credentials/
└── src/
    ├── openapi/dto/api.dto.ts                  # + createZodDto para endpoints biométricos
    └── auth/
        ├── firebase-admin.service.ts           # + createCustomToken(uid)
        ├── biometric-auth.service.ts           # Registro SPKI, geração de challenge, verificação ECDSA P-256 e revogação
        ├── biometric-auth.service.spec.ts      # Testes unitários (assinatura real, replay, expiração, 403, anti-IDOR)
        ├── auth.controller.ts                  # + POST /auth/biometric/{register,challenge,verify}, DELETE /auth/biometric/credentials/:id
        ├── auth.module.ts                      # + BiometricAuthService
        └── biometric-auth-http.spec.ts         # Testes de integração HTTP (Supertest)

apps/web/src/features/auth/
├── services/firebase-auth.service.ts           # + signInWithGoogle() via GoogleAuthProvider + signInWithPopup
├── hooks/use-auth.tsx                          # + loginWithGoogle() chamando POST /auth/sync (role AUTONOMO para novos)
└── pages/
    ├── login-page.tsx                          # + botão "Continuar com Google" (respeitando MFA para ADMIN/PROFISSIONAL)
    └── login-page.test.tsx                     # + testes do botão "Continuar com Google" e cancelamento

apps/mobile/
├── pubspec.yaml                                # + google_sign_in, local_auth, cryptography
├── android/app/src/main/
│   ├── AndroidManifest.xml                     # + USE_BIOMETRIC permission
│   └── kotlin/.../MainActivity.kt              # Estender FlutterFragmentActivity (requisito local_auth)
├── ios/Runner/Info.plist                       # + NSFaceIDUsageDescription
├── lib/
│   ├── core/
│   │   ├── api/generated/auth/                 # Regenerado via swagger_parser (NÃO editar manualmente)
│   │   └── security/
│   │       └── biometric_enrollment_storage.dart # Cofre flutter_secure_storage para credencial + dismissed users
│   └── features/
│       ├── auth/
│       │   ├── data/
│       │   │   ├── firebase_auth_gateway.dart  # + signInWithGoogle(), signInWithCustomToken()
│       │   │   ├── biometric_auth_gateway.dart # Abstração local_auth + ECDSA P-256 (cryptography)
│       │   │   └── auth_repository.dart        # + signInWithGoogleAndSync, enableBiometric, signInWithBiometric, disableBiometric
│       │   ├── domain/
│       │   │   ├── auth_state.dart             # + pendingBiometricPrompt em AuthAuthenticated
│       │   │   └── auth_error_mapper.dart      # + mapeamento de erros Google/biometria/revogação
│       │   ├── application/
│       │   │   └── auth_controller.dart        # + loginWithGoogle, enableBiometricLogin, dismissBiometricPrompt, loginWithBiometric, disableBiometricLogin
│       │   └── presentation/
│       │       ├── pages/login_page.dart       # + botão "Continuar com Google" + botão "Entrar com digital"
│       │       └── widgets/biometric_opt_in_dialog.dart # Convite amigável pós-login Google ("Ativar agora" / "Agora não")
│       └── shell/presentation/
│           ├── pages/patient_shell_page.dart   # Dispara BiometricOptInDialog quando pendingBiometricPrompt == true
│           └── tabs/profile_tab.dart           # Switch "Acesso rápido com digital" (ativar/desativar)
└── test/features/
    ├── auth/
    │   ├── auth_test_fakes.dart                # + fakes de Google, BiometricAuthGateway e BiometricEnrollmentStorage
    │   ├── google_biometric_auth_controller_test.dart
    │   └── google_biometric_pages_widget_test.dart
    └── shell/
        └── profile_biometric_widget_test.dart
```

**Structure Decision**: Expansão natural da arquitetura monorepo existente (`packages/shared` → `apps/api` → `apps/mobile`), mantendo OpenAPI como ponte única de contratos e isolando integrações nativas (`google_sign_in`, `local_auth`, `cryptography`) atrás de gateways testáveis no Flutter.

## Complexity Tracking

Nenhuma violação constitucional identificada.
