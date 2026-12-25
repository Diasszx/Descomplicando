# Implementation Plan: Acesso de Profissionais no Aplicativo Mobile

**Branch**: `010-mobile-professional-access` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/010-mobile-professional-access/spec.md`

## Summary

Habilitar o perfil `PROFISSIONAL` no aplicativo Flutter (`apps/mobile`) com paridade clínica em relação ao portal web:
- **Autenticação & MFA**: telas nativas de `MFA_SETUP` (QR Code + chave copiável + confirmação 6 dígitos) e `MFA_VERIFY`, além de login biométrico após MFA verificado. `ADMIN` permanece bloqueado.
- **Shell Profissional & Contexto Clínico**: 4 abas (`Pacientes`, `Jogos`, `Progresso`, `Perfil`), banner fixo de contexto ("Modo Teste Livre" vs. "Atendendo: Paciente") bloqueado durante partidas, e trava opcional de sessão (`local_auth` biometria/PIN) ao entregar o aparelho à criança.
- **Carteira & Convites**: listar/buscar/filtrar pacientes, cadastrar (convite padrão ou senha temporária), editar plano/jogos/meta semanal, confirmar (com correção de e-mail) e reenviar convites.
- **Progresso & Conexões de IA**: métricas do paciente ativo na aba `Progresso` e gestão completa de `Conexões de IA` (lista, histórico de 90 dias, revogação) na aba `Perfil`, usando exclusivamente clients gerados via `swagger_parser`.

Detalhes em [research.md](./research.md).

## Technical Context

**Language/Version**: Dart / Flutter (channel stable, SDK `^3.13.2`) em `apps/mobile`; TypeScript 5.7 em `apps/api` (ajustes pontuais de DTOs Swagger + biometria pós-MFA).

**Primary Dependencies**:
- **Já existentes em `apps/mobile`**: `flutter_riverpod`, `go_router`, `dio`, `retrofit`, `json_serializable`, `swagger_parser`, `flutter_secure_storage`, `firebase_auth`, `google_sign_in`, `local_auth`, `cryptography`, `firebase_messaging`.
- **Nova em `apps/mobile`**: `qr_flutter: ^4.1.0` (renderização offline do QR Code TOTP na tela `MFA_SETUP`).

**Storage**: `flutter_secure_storage` para credenciais biométricas e sessão segura; estado do contexto clínico em memória via Riverpod (zerado no logout/timeout de 30 min).

**Testing**: `flutter test` (unitários de controllers/providers + widget tests das telas MFA, shell profissional, trava de sessão, carteira/convites e conexões de IA) e `jest` em `apps/api` para ajuste de biometria de profissional.

**Target Platform**: Android e iOS (`apps/mobile`).

**Project Type**: Mobile app Flutter dentro de monorepo Turborepo/pnpm.

**Performance Goals**: Login + início de partida em contexto de paciente < 90 s (SC-001); confirmação de convite criado pela IA < 30 s (SC-005).

**Constraints**: Zero DTOs manuais em Dart; zero cores hex hardcodadas em widgets de feature (usar `AppTheme` / tokens semânticos); `Semantics` e alvos >= `48x48dp`; timeout de inatividade de 30 min; `ADMIN` bloqueado.

**Scale/Scope**: 1 nova dependência Dart (`qr_flutter`), 2 telas MFA, 1 shell profissional com 4 abas, 1 feature `patients` completa, migração de `ai_connections` para client gerado.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princípio | Verificação | Status |
|---|---|---|
| I. Contratos compartilhados / OpenAPI → Dart | Todas as chamadas HTTP do mobile (MFA, pacientes, convites, jogos, conexões de IA) consomem models/clients gerados via `openapi:generate` → `swagger_parser` → `build_runner`. Zero DTOs manuais | ✅ |
| III. Segurança e MFA obrigatório | `PROFISSIONAL` só entra após `MFA_SETUP`/`MFA_VERIFY`. `ADMIN` permanece bloqueado. Biometria só habilitada após MFA verificado. Timeout de 30 min preservado | ✅ |
| III. Menor privilégio / IDOR | Todos os endpoints continuam filtrando por `professionalId` no backend; trava local protege a tela no consultório | ✅ |
| IV. Test-First e CI | `flutter analyze` + `flutter test` cobrindo MFA, contexto clínico, trava de sessão, convites e conexões de IA | ✅ |
| V. Design System e Zero Anúncios | Tokens semânticos de `lib/core/theme/app_theme.dart`, `FonoGameCard`, `FonoGamifiedButton`, `Semantics` e zero anúncios | ✅ |
| Guardrails Mobile | `flutter_secure_storage`, zero chamadas HTTP em widgets, zero imports cross-app | ✅ |

**Resultado do gate**: APROVADO sem violações.

## Project Structure

### Documentation (this feature)

```text
specs/010-mobile-professional-access/
├── plan.md              # Este arquivo
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── mobile-api-usage.md
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
apps/api/src/
├── openapi/dto/api.dto.ts              # + DTOs Swagger para AiConnections e PatientInvites
├── ai-connections/ai-connections.controller.ts  # + @ApiOkResponse/@ApiOperation
├── patients/patients.controller.ts     # + @ApiBody/@ApiOkResponse nos endpoints de convite
└── auth/biometric-auth.service.ts      # suporte a sessão MFA confiável após login biométrico

apps/mobile/
├── pubspec.yaml                        # + qr_flutter
└── lib/
    ├── core/api/generated/             # regenerado via swagger_parser + build_runner
    ├── features/
    │   ├── auth/
    │   │   ├── domain/auth_state.dart  # + AuthRequiresMfaSetup, AuthRequiresMfaVerify
    │   │   ├── application/auth_controller.dart # libera PROFISSIONAL, trata MFA
    │   │   └── presentation/pages/
    │   │       ├── mfa_setup_page.dart
    │   │       ├── mfa_verify_page.dart
    │   │       └── role_blocked_page.dart # apenas ADMIN
    │   ├── patients/
    │   │   ├── data/patients_repository.dart
    │   │   ├── application/
    │   │   │   ├── clinical_context_controller.dart  # contexto + trava de sessão
    │   │   │   └── patients_controller.dart
    │   │   └── presentation/
    │   │       ├── pages/patients_tab.dart
    │   │       ├── pages/patient_form_page.dart
    │   │       └── widgets/ (clinical_context_banner.dart, patient_card.dart, confirm_invite_sheet.dart)
    │   ├── shell/presentation/
    │   │   ├── pages/professional_shell_page.dart    # 4 abas + banner + trava
    │   │   └── tabs/profile_tab.dart                 # + link para Conexões de IA
    │   └── ai_connections/
    │       ├── data/ai_connections_repository.dart   # usa client gerado
    │       └── presentation/pages/ai_connections_page.dart # + histórico de auditoria 90d
    └── app/router.dart                               # rotas MFA, shell profissional, conexões de IA
```

**Structure Decision**: Expansão modular dentro de `apps/mobile/lib/features/` seguindo exatamente a arquitetura existente (Riverpod + Repository + Generated OpenAPI Clients), com ajustes mínimos de DTOs Swagger e biometria em `apps/api`.

## Complexity Tracking

Nenhuma violação à Constituição identificada.
