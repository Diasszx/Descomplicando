# Implementation Plan: Metas Semanais e Notificações Push no Android

**Branch**: `008-weekly-goal-notifications` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/008-weekly-goal-notifications/spec.md`

## Summary

Permitir que o profissional fonoaudiólogo configure, no cadastro/edição de cada paciente na web, os dias da semana e um horário único de lembrete (onde a quantidade de dias selecionados define automaticamente a meta semanal de 1 a 7x/semana) e acompanhe o progresso semanal na lista de pacientes. No backend (`apps/api`), calcular o progresso semanal (máx. 1 crédito por dia calendário para sessões `CASA_REMOTO` com status `COMPLETED`, ciclo segunda–domingo em `America/Sao_Paulo`), disparar notificações push progressivas via Firebase Cloud Messaging (FCM) através de um agendador em minuto (`@nestjs/schedule`) com idempotência transacional no PostgreSQL, e enviar um push único de parabéns ao atingir 100% da meta. No aplicativo Android (`apps/mobile`), integrar `firebase_messaging` + `flutter_local_notifications` para receber/exibir pushes com privacidade clínica, navegar direto para os jogos ao tocar na notificação, exibir o card de progresso semanal e oferecer controle simples de opt-in/opt-out de notificações ao paciente.

## Technical Context

**Language/Version**: TypeScript 5.7 (Node.js 22+ na API e React 18+ na Web), Dart 3.x / Flutter (channel stable) no Mobile  
**Primary Dependencies**:
- `packages/shared`: `zod` (`^3.24.2`)
- `apps/api`: NestJS 10, Prisma ORM 6, `nestjs-zod`, `@nestjs/swagger`, `firebase-admin` (`^13.10.0` — `firebase-admin/messaging`), `@nestjs/schedule` (novo)
- `apps/web`: React 18+, Vite, Tailwind CSS, shadcn/ui (Radix UI), React Hook Form + Zod, TanStack Query, Axios, Lucide Icons
- `apps/mobile`: Flutter, `flutter_riverpod`, `go_router`, `dio`, `retrofit`, `swagger_parser`, `firebase_core`, `firebase_messaging` (novo), `flutter_local_notifications` (novo)

**Storage**: PostgreSQL gerenciado via Prisma ORM (3 novas tabelas: `patient_weekly_goals`, `notification_device_tokens`, `notification_dispatch_logs` + 3 enums)  
**Testing**: Jest + Supertest (`apps/api`), Vitest + Testing Library (`packages/shared`, `apps/web`), `flutter test` (`apps/mobile`)  
**Target Platform**: Web (Profissional), Backend Linux/Container (Render), Mobile Android API 24+ (com suporte explícito a permissão `POST_NOTIFICATIONS` no Android 13+ / API 33+)  
**Project Type**: Monorepo Full-Stack (API + Web + Mobile Flutter + Shared Contracts)  
**Performance Goals**: Disparo de lembretes em até 5 minutos do horário agendado (`SC-003`), cálculo de progresso semanal em < 50ms por paciente sem queries N+1 na listagem de pacientes  
**Constraints**: Zero dados clínicos sensíveis no texto do push (`FR-016`), idempotência estrita contra duplicidades (`FR-010`), isolamento rigoroso por `profissionalId` (prevenção de IDOR), zero DTOs manuais em Dart (obrigatório via `openapi.json` → `swagger_parser`)  
**Scale/Scope**: 4 User Stories (US1–US4), foco no modelo clínico (`PROFISSIONAL` + `PACIENTE`), entrega push exclusiva Android v1 (`AUTONOMO` e iOS/Web Push fora de escopo)

## Constitution Check

*GATE: Evaluated before Phase 0 research and re-checked post-Phase 1 design.*

- **I. Monorepo e Contratos Compartilhados**: ✅ PASS — Todos os novos schemas Zod residem em `packages/shared/src/notifications/` e `packages/shared/src/patients/`, são expostos em `apps/api/openapi.json` via `@nestjs/swagger` + `nestjs-zod`, e o `apps/mobile` consome exclusivamente models/clients gerados por `swagger_parser` + `build_runner`.
- **II. Tipagem Estrita (Zero-Any)**: ✅ PASS — Nenhum `any`; erros do Firebase Messaging tratados via `unknown` e type guards explícitos.
- **III. Segurança em Profundidade, PMP e Prevenção de IDOR**: ✅ PASS — `FirebaseAuthGuard` (`checkRevoked: true`), `SessionReadyGuard` e `RolesGuard` em todas as rotas; identidade obtida exclusivamente via `@CurrentUser()`; configuração da meta do paciente filtrada pelo `professionalId` autenticado; paciente só acessa `/notifications/weekly-goal/me` e nunca altera dias/horário da meta; textos de push livres de dados clínicos sensíveis.
- **IV. Test-First e Qualidade Automatizada**: ✅ PASS — Testes unitários e de integração planejados para cálculo de semana/1-crédito-por-dia, builder de mensagens progressivas, scheduler/idempotência, isolamento 403, formulário web e widgets/controller Flutter.
- **V. Frontend Feature-based, Design System Canônico e Zero Anúncios**: ✅ PASS — Novos componentes Web em `apps/web/src/features/patients/components/` usando shadcn/ui e tokens semânticos (sem cores hexadecimais hardcodadas), React Hook Form + Zod, TanStack Query com estados Loading/Empty/Error; widgets Flutter usando tokens de `lib/core/theme/app_theme.dart` e `Semantics` com alvos >= 48x48dp.
- **VI. Banco de Dados Relacional e Migrations Controladas**: ✅ PASS — Apenas migrations aditivas via Prisma Migrate (zero comandos destrutivos, zero `$queryRawUnsafe`).
- **VII. Observabilidade e Privacidade**: ✅ PASS — Logs estruturados via `StructuredLoggerService` sem jamais registrar tokens FCM completos, JWTs ou nomes/dados clínicos sensíveis.

**Gate Status**: ✅ ALL GATES PASSED (sem violações; tabela de Complexity Tracking não aplicável).

## Project Structure

### Documentation (this feature)

```text
specs/008-weekly-goal-notifications/
├── spec.md                              # Especificação funcional (concluída)
├── plan.md                              # Este arquivo
├── research.md                          # Decisões técnicas (FCM, Scheduler, Timezone, OpenAPI)
├── data-model.md                        # Novas tabelas Prisma, índices e projeção WeeklyGoalProgress
├── quickstart.md                        # Guia de setup e validação end-to-end
├── contracts/
│   └── notifications-api.yaml           # Contratos OpenAPI das extensões /patients e /notifications
├── checklists/
│   └── requirements.md                  # Checklist de qualidade da spec
└── tasks.md                             # Lista de tarefas (/speckit-tasks)
```

### Source Code (repository root)

```text
packages/shared/src/
├── notifications/
│   ├── index.ts
│   ├── notifications.schema.ts          # WeeklyGoalInput, WeeklyGoalProgress, DeviceToken, Preferences
│   └── notifications.schema.test.ts
├── patients/
│   ├── patients.schema.ts               # Extensão com weeklyGoal opcional no request e no summary
│   └── patients.schema.test.ts
└── index.ts                             # Re-export de ./notifications

apps/api/
├── prisma/
│   ├── schema.prisma                    # PatientWeeklyGoal, NotificationDeviceToken, NotificationDispatchLog
│   └── migrations/<timestamp>_add_weekly_goal_notifications/
├── src/
│   ├── config/env.ts                    # NOTIFICATIONS_SCHEDULER_ENABLED (boolean default true)
│   ├── auth/firebase-admin.service.ts   # Expor getMessaging() reutilizando app Firebase inicializado
│   ├── notifications/
│   │   ├── notifications.module.ts
│   │   ├── notifications.controller.ts  # PUT/DELETE /devices, GET /weekly-goal/me, PATCH /preferences
│   │   ├── weekly-goal-progress.service.ts      # Cálculo de semana/1-crédito-por-dia em America/Sao_Paulo
│   │   ├── weekly-goal-progress.service.spec.ts
│   │   ├── notification-message.builder.ts      # Mensagens progressivas (1x, início, meio, falta 1, parabéns)
│   │   ├── notification-message.builder.spec.ts
│   │   ├── fcm-push.service.ts                  # Envio FCM + limpeza automática de tokens inválidos
│   │   ├── notifications.service.ts             # CRUD de meta, registro de device, trigger de parabéns
│   │   ├── notifications.service.spec.ts
│   │   ├── notifications-scheduler.service.ts   # Cron 1 min + janela 5 min + idempotência
│   │   └── notifications-scheduler.service.spec.ts
│   ├── patients/
│   │   ├── patients.service.ts          # Persistir weeklyGoal no create/update e anexar progresso no list
│   │   └── patients.service.spec.ts
│   ├── games/
│   │   ├── game-sessions.service.ts     # Hook pós-conclusão CASA_REMOTO para push de parabéns
│   │   └── game-sessions.service.spec.ts
│   ├── openapi/dto/api.dto.ts           # DTOs Swagger para endpoints de notificações e extensão de patients
│   └── app.module.ts                    # Registrar ScheduleModule.forRoot() e NotificationsModule

apps/web/src/features/patients/
├── components/
│   ├── weekly-goal-fields.tsx           # Seletor de dias (Seg–Dom) + horário único + badge meta derivada
│   ├── weekly-goal-badge.tsx            # Indicador "2/3 esta semana" / "Concluída" / "Sem meta"
│   ├── patient-modal.tsx                # Integrar WeeklyGoalFields com RHF + Zod
│   ├── patient-modal.test.tsx
│   └── patients-view.tsx                # Exibir WeeklyGoalBadge na listagem de pacientes
└── services/patients-api.service.ts     # Tipagem automática via @fono/shared

apps/mobile/
├── pubspec.yaml                         # Adicionar firebase_messaging e flutter_local_notifications
├── android/app/src/main/AndroidManifest.xml  # POST_NOTIFICATIONS + default_notification_channel_id
├── lib/
│   ├── core/
│   │   ├── api/generated/               # Models/clients gerados automaticamente via swagger_parser
│   │   └── notifications/
│   │       └── push_notification_service.dart   # FCM, canal Android, foreground, tap -> /shell, logout cleanup
│   ├── features/
│   │   ├── auth/application/auth_controller.dart # Registrar token após login e revogar no logout
│   │   ├── notifications/
│   │   │   ├── application/weekly_goal_controller.dart
│   │   │   ├── data/notifications_repository.dart
│   │   │   └── presentation/widgets/
│   │   │       ├── weekly_goal_card.dart        # Card de progresso semanal na tela de jogos
│   │   │       └── notification_opt_in_tile.dart # Switch ativar/desativar lembretes no perfil
│   │   └── shell/presentation/tabs/
│   │       ├── games_tab.dart           # Exibir WeeklyGoalCard no topo do catálogo
│   │       └── profile_tab.dart         # Exibir NotificationOptInTile
└── test/features/notifications/
    └── weekly_goal_card_test.dart
```

**Structure Decision**: Expansão direta do monorepo existente (`packages/shared`, `apps/api`, `apps/web`, `apps/mobile`), mantendo a arquitetura feature-based em Web e Mobile e modular em NestJS, sem criar novos pacotes ou microsserviços.
