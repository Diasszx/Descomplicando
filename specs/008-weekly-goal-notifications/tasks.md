# Tasks: Metas Semanais e Notificações Push no Android

**Input**: Design documents from `/specs/008-weekly-goal-notifications/`  
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [notifications-api.yaml](./contracts/notifications-api.yaml), [quickstart.md](./quickstart.md)

**Tests**: Incluídos conforme Princípio IV da Constituição (*Test-First e Qualidade Automatizada*): regras de negócio, contratos Zod, checagens de autorização (`403 Forbidden`), scheduler/idempotência, formulário Web e widgets Flutter.

**Organization**: Tarefas organizadas por fase e por User Story (US1–US4) para permitir implementação e validação independentes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode ser executada em paralelo (arquivos distintos, sem dependência de tarefa incompleta)
- **[Story]**: User Story correspondente (`[US1]`, `[US2]`, `[US3]`, `[US4]`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Instalar dependências necessárias na API e no app Android e configurar permissões/variáveis de ambiente base.

- [X] T001 Instalar `@nestjs/schedule` nas dependências da API em `apps/api/package.json`
- [X] T002 [P] Adicionar `firebase_messaging` e `flutter_local_notifications` nas dependências do app Flutter em `apps/mobile/pubspec.yaml`
- [X] T003 [P] Adicionar permissão `android.permission.POST_NOTIFICATIONS` e `<meta-data android:name="com.google.firebase.messaging.default_notification_channel_id" android:value="fono_weekly_goal" />` em `apps/mobile/android/app/src/main/AndroidManifest.xml`
- [X] T004 [P] Adicionar validação Zod para variável opcional `NOTIFICATIONS_SCHEDULER_ENABLED` (boolean com default `true`, desabilitada em `NODE_ENV=test`) em `apps/api/src/config/env.ts` e atualizar `apps/api/.env.example`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Modelagem relacional, contratos Zod compartilhados, serviço central de cálculo semanal e estrutura base do `NotificationsModule`. **Bloqueia todas as User Stories.**

- [X] T005 Adicionar enums (`NotificationPlatform`: `ANDROID | IOS | WEB`; `NotificationDispatchKind`: `DAILY_REMINDER | GOAL_COMPLETED`; `NotificationDispatchStatus`: `SENT | SKIPPED | FAILED`) e models `PatientWeeklyGoal` (`patient_weekly_goals`, relação 1:1 com `Patient`, `daysOfWeek Int[]`, `reminderTime String? @db.VarChar(5)`, `timezone String @default("America/Sao_Paulo") @db.VarChar(64)`, `isEnabled Boolean @default(false)`, `patientNotificationsEnabled Boolean @default(true)`, índice `[isEnabled, reminderTime]`), `NotificationDeviceToken` (`notification_device_tokens`, `token String @unique @db.VarChar(512)`, `platform NotificationPlatform @default(ANDROID)`, `deviceLabel String? @db.VarChar(120)`, `isActive Boolean @default(true)`, `lastSeenAt`, `revokedAt`, índice `[userId, platform, isActive]`) e `NotificationDispatchLog` (`notification_dispatch_logs`, `weekKey String @db.VarChar(10)`, `referenceDate String @db.VarChar(10)`, `targetCount Int`, `remainingCount Int`, `errorCode String? @db.VarChar(120)`, unique `[patientId, kind, weekKey, referenceDate]`, índice `[patientId, weekKey]`) em `apps/api/prisma/schema.prisma`
- [X] T006 Gerar e validar a migration Prisma aditiva `add_weekly_goal_notifications` em `apps/api/prisma/migrations/` e regerar o Prisma Client via `pnpm --filter @fono/api db:generate`
- [X] T007 [P] Criar schemas Zod de notificações (`WeeklyGoalInputSchema` validando `daysOfWeek` inteiros únicos ordenados `1..7` tamanho `0..7` e `reminderTime` `HH:mm` obrigatório quando `daysOfWeek.length > 0` ou `null` quando vazio; `WeeklyGoalProgressSchema`; `NotificationPlatformSchema`; `RegisterNotificationDeviceRequestSchema` com `token` 20..512 chars e `deviceLabel` max 120 chars opcional/nullable; `RegisterNotificationDeviceResponseSchema`; `UnregisterNotificationDeviceRequestSchema`; `UpdateNotificationPreferencesRequestSchema`) em `packages/shared/src/notifications/notifications.schema.ts`, exportar em `packages/shared/src/notifications/index.ts` e re-exportar em `packages/shared/src/index.ts`
- [X] T008 [P] Estender `CreatePatientRequestSchema` e `UpdatePatientRequestSchema` com `weeklyGoal: WeeklyGoalInputSchema.optional()` e incluir `weeklyGoal: WeeklyGoalProgressSchema` em `PatientSummarySchema` em `packages/shared/src/patients/patients.schema.ts`
- [X] T009 [P] Criar testes unitários dos novos schemas Zod (incluindo deduplicação/ordenação de `daysOfWeek`, rejeição de `daysOfWeek.length > 0` sem `reminderTime`, normalização de `reminderTime` para `null` quando `daysOfWeek` vazio e limites de `token`) em `packages/shared/src/notifications/notifications.schema.test.ts` e atualizar `packages/shared/src/patients/patients.schema.test.ts`
- [X] T010 Implementar `WeeklyGoalProgressService` em `apps/api/src/notifications/weekly-goal-progress.service.ts` para calcular janela semanal (segunda-feira `00:00` a domingo `23:59:59.999` em `America/Sao_Paulo` via `Intl.DateTimeFormat`), `weekKey` ISO (`YYYY-Www`), datas calendário distintas com sessão `origin = 'CASA_REMOTO'`, `status = 'COMPLETED'`, `deletedAt = null` (máx. 1 crédito/dia) e projeção `WeeklyGoalProgress` (unitária e em lote para lista de pacientes sem N+1)
- [X] T011 [P] Criar testes unitários para `WeeklyGoalProgressService` cobrindo 1 crédito por dia (múltiplas sessões no mesmo dia), exclusão de `CLINICA_PRESENCIAL` e `ABANDONED`, prática em dia fora dos dias agendados, virada de semana (domingo 23:59 → segunda 00:00 em `America/Sao_Paulo`) e contabilização retroativa na semana atual em `apps/api/src/notifications/weekly-goal-progress.service.spec.ts`
- [X] T012 Criar `NotificationsModule` em `apps/api/src/notifications/notifications.module.ts` e registrar `ScheduleModule.forRoot()` e `NotificationsModule` em `apps/api/src/app.module.ts`

**Checkpoint**: Base de dados, contratos Zod e cálculo semanal prontos. As User Stories já podem ser implementadas.

---

## Phase 3: User Story 1 - Configuração de Meta Semanal e Lembretes pelo Profissional (Priority: P1) 🎯 MVP

**Goal**: Permitir que o profissional configure, edite ou desative os dias da semana (derivando a meta 1–7x) e o horário único de lembrete no cadastro/edição do paciente na web, com isolamento por carteira (`professionalId`).

**Independent Test**: Cadastrar ou editar um paciente no painel web selecionando Seg/Qua/Sex às 18:00, confirmar que a meta salva como `3x/semana`, reabrir o modal para verificar persistência, desmarcar todos os dias para desativar e confirmar resposta `403` em tentativa cruzada entre profissionais.

### Tests for User Story 1

- [X] T013 [P] [US1] Adicionar testes unitários em `apps/api/src/patients/patients.service.spec.ts` cobrindo criação/atualização de paciente com `weeklyGoal` ativo, atualização de dias/horário no meio da semana, desativação com `daysOfWeek: []` e bloqueio `403 Forbidden` para paciente de outro profissional
- [X] T014 [P] [US1] Atualizar testes de formulário em `apps/web/src/features/patients/components/patient-modal.test.tsx` validando seleção de dias (badge `Meta: 3x por semana`), obrigatoriedade de horário quando há dias marcados e submissão do payload `weeklyGoal`

### Implementation for User Story 1

- [X] T015 [US1] Atualizar `PatientsService` em `apps/api/src/patients/patients.service.ts` para persistir `PatientWeeklyGoal` de forma transacional em `createPatient` e `updatePatient` (derivando `isEnabled = daysOfWeek.length > 0` e normalizando `reminderTime = null` quando vazio) e retornar `weeklyGoal` via `WeeklyGoalProgressService`
- [X] T016 [US1] Atualizar DTOs Swagger (`CreatePatientRequestDto`, `UpdatePatientRequestDto`, `PatientSummaryDto`) em `apps/api/src/openapi/dto/api.dto.ts` para refletir `weeklyGoal`
- [X] T017 [P] [US1] Criar componente acessível `WeeklyGoalFields` (pílulas interativas Seg–Dom com `aria-pressed`, badge dinâmico `Meta: Nx por semana` / `Sem meta semanal`, campo de horário `HH:mm` condicional com React Hook Form + tokens semânticos do Design System) em `apps/web/src/features/patients/components/weekly-goal-fields.tsx`
- [X] T018 [US1] Integrar `WeeklyGoalFields` ao formulário de criação e edição de paciente em `apps/web/src/features/patients/components/patient-modal.tsx` (carregando valores existentes no modo edição e validando via schema Zod compartilhado)

**Checkpoint**: Profissional configura, edita e desativa a meta semanal de cada paciente na web com persistência e isolamento clínico validados.

---

## Phase 4: User Story 2 - Disparo de Notificações Push Progressivas no Android (Priority: P1)

**Goal**: Enviar notificações push progressivas via FCM nos dias e horários configurados pelo profissional (respeitando "não enviar se já jogou hoje ou já bateu a meta"), enviar push único de parabéns ao completar 100% da meta semanal, e receber/abrir diretamente nos jogos no app Android.

**Independent Test**: Registrar um dispositivo Android autenticado via `PUT /notifications/devices`, executar o scheduler para cada estágio (0/3, 1/3, 2/3 concluídos) verificando o texto progressivo e idempotência, concluir a 3ª prática semanal validando o push único de parabéns, tocar na notificação confirmando abertura em `/shell` e revogar o token no logout.

### Tests for User Story 2

- [X] T019 [P] [US2] Criar testes unitários para `NotificationMessageBuilder` cobrindo meta 1x (`0/1`), início (`0/N`), progresso intermediário (`faltando 2..N-1`), reta final (`faltando 1`), parabéns (`100%`) e garantia de ausência de dados clínicos sensíveis em `apps/api/src/notifications/notification-message.builder.spec.ts`
- [X] T020 [P] [US2] Criar testes unitários para `NotificationsSchedulerService` cobrindo disparo na janela de 5 min, supressão quando já jogou hoje, supressão quando meta já concluída, supressão quando `patientNotificationsEnabled = false`, idempotência (não duplicar mesmo dia) e desativação de token FCM inválido em `apps/api/src/notifications/notifications-scheduler.service.spec.ts`
- [X] T021 [P] [US2] Adicionar teste em `apps/api/src/games/game-sessions.service.spec.ts` verificando que a conclusão de uma sessão `CASA_REMOTO` que atinge a meta semanal aciona a notificação de parabéns (e que falhas no envio de push nunca quebram o encerramento da sessão)

### Implementation for User Story 2

- [X] T022 [P] [US2] Implementar `NotificationMessageBuilder` (função pura determinística gerando `{ title, body }` em português do Brasil sem dados clínicos) em `apps/api/src/notifications/notification-message.builder.ts`
- [X] T023 [P] [US2] Expor método `getMessaging()` reutilizando a instância Firebase Admin inicializada em `apps/api/src/auth/firebase-admin.service.ts`
- [X] T024 [US2] Implementar `FcmPushService` em `apps/api/src/notifications/fcm-push.service.ts` enviando push Android (`channelId: 'fono_weekly_goal'`, `data: { type: 'weekly_goal', route: '/shell' }`) para tokens ativos do usuário, tratando erros com `unknown` + type guards e marcando tokens inválidos (`messaging/registration-token-not-registered`, `messaging/invalid-registration-token`) como `isActive = false` com `revokedAt = now()`
- [X] T025 [US2] Implementar `NotificationsService` em `apps/api/src/notifications/notifications.service.ts` com `registerDevice` (upsert por `token` reatribuindo `userId`, `isActive = true`, `revokedAt = null`), `unregisterDevice` (marca `isActive = false`, `revokedAt = now()` para `(userId, token)`) e `notifyWeeklyGoalCompletedIfNeeded(patientId)` (idempotente via `NotificationDispatchLog` com `kind = 'GOAL_COMPLETED'` e `referenceDate = 'WEEK'`)
- [X] T026 [US2] Implementar `NotificationsSchedulerService` em `apps/api/src/notifications/notifications-scheduler.service.ts` com `@Cron(CronExpression.EVERY_MINUTE)` (respeitando `env.NOTIFICATIONS_SCHEDULER_ENABLED`), avaliando metas ativas dentro da janela de até 5 minutos no fuso horário da meta, gravando `NotificationDispatchLog` (`kind = 'DAILY_REMINDER'`, `referenceDate = YYYY-MM-DD`) de forma idempotente e disparando via `FcmPushService`
- [X] T027 [US2] Integrar chamada assíncrona segura (`try/catch` com log estruturado sem PII) a `NotificationsService.notifyWeeklyGoalCompletedIfNeeded` ao finalizar sessões `CASA_REMOTO` com status `COMPLETED` em `apps/api/src/games/game-sessions.service.ts`
- [X] T028 [US2] Criar `NotificationsController` em `apps/api/src/notifications/notifications.controller.ts` com `PUT /notifications/devices` (`@Roles('PACIENTE', 'AUTONOMO')`) e `DELETE /notifications/devices` (`@Roles('PACIENTE', 'AUTONOMO')`), registrando DTOs Swagger em `apps/api/src/openapi/dto/api.dto.ts`
- [X] T029 [US2] Implementar `PushNotificationService` em `apps/mobile/lib/core/notifications/push_notification_service.dart` configurando canal Android `fono_weekly_goal`, solicitando permissão `POST_NOTIFICATIONS` no Android 13+, exibindo notificações em foreground via `flutter_local_notifications`, ouvindo `onTokenRefresh`, tratando tap (`getInitialMessage`, `onMessageOpenedApp` e tap local) para navegar para `/shell` via `GoRouter`, e encapsulando registro/revogação de token na API gerada
- [X] T030 [US2] Integrar `PushNotificationService` ao ciclo de autenticação (registrar token após login autenticado de `PACIENTE` e revogar token antes de encerrar sessão no logout) em `apps/mobile/lib/features/auth/application/auth_controller.dart` e inicializar handler de background FCM em `apps/mobile/lib/main.dart`

**Checkpoint**: Fluxo completo de notificações push progressivas e de celebração no Android funcionando de ponta a ponta.

---

## Phase 5: User Story 3 - Regra de Contabilização Diária e Visualização da Meta no App Android (Priority: P2)

**Goal**: Exibir o progresso da meta semanal na tela de jogos do paciente no Android e oferecer um controle simples no perfil para ativar/desativar notificações push sem permitir edição dos dias/horário definidos pelo profissional.

**Independent Test**: Abrir o app Android autenticado como `PACIENTE`, conferir o card de progresso ("X de N dias concluídos na semana"), jogar 2 sessões no mesmo dia verificando que o contador avança apenas +1, e alternar o switch de notificações na aba Perfil confirmando persistência via `PATCH /notifications/weekly-goal/me/preferences`.

### Tests for User Story 3

- [X] T031 [P] [US3] Adicionar testes unitários em `apps/api/src/notifications/notifications.service.spec.ts` cobrindo `getMyWeeklyGoalProgress` e `updateMyNotificationPreferences` (confirmando que paciente só altera `patientNotificationsEnabled` e que outros perfis recebem `403 Forbidden`)
- [X] T032 [P] [US3] Criar testes de widget em `apps/mobile/test/features/notifications/weekly_goal_card_test.dart` validando renderização de meta em andamento (`1 de 3 dias`), meta concluída (`Meta da semana concluída!`), ocultação quando `isEnabled = false`, acessibilidade (`Semantics`) e toggle do `NotificationOptInTile`

### Implementation for User Story 3

- [X] T033 [US3] Adicionar endpoints `GET /notifications/weekly-goal/me` e `PATCH /notifications/weekly-goal/me/preferences` (`@Roles('PACIENTE')`) em `apps/api/src/notifications/notifications.controller.ts` com métodos correspondentes em `apps/api/src/notifications/notifications.service.ts` e DTOs Swagger em `apps/api/src/openapi/dto/api.dto.ts`
- [X] T034 [US3] Compilar `@fono/shared`, regerar `apps/api/openapi.json` (`pnpm --filter @fono/api openapi:generate`) e sincronizar clients/models Dart em `apps/mobile/lib/core/api/generated/` via `dart run swagger_parser` e `dart run build_runner build --delete-conflicting-outputs` (zero DTOs manuais em Dart)
- [X] T035 [US3] Criar `NotificationsRepository` em `apps/mobile/lib/features/notifications/data/notifications_repository.dart` e `WeeklyGoalController` (Riverpod) em `apps/mobile/lib/features/notifications/application/weekly_goal_controller.dart` consumindo exclusivamente os clients gerados em `lib/core/api/generated/` e tratando estados loading/error/empty
- [X] T036 [P] [US3] Criar widget `WeeklyGoalCard` (barra de progresso semanal, contagem `X de N dias concluídos`, dias/horário configurados, estado de meta concluída, usando tokens semânticos de `lib/core/theme/app_theme.dart` e `Semantics`) em `apps/mobile/lib/features/notifications/presentation/widgets/weekly_goal_card.dart`
- [X] T037 [P] [US3] Criar widget `NotificationOptInTile` (switch acessível >= 48x48dp para ativar/desativar lembretes push com feedback visual de salvamento/erro, sem edição de meta) em `apps/mobile/lib/features/notifications/presentation/widgets/notification_opt_in_tile.dart`
- [X] T038 [US3] Integrar `WeeklyGoalCard` no topo da lista de jogos em `apps/mobile/lib/features/shell/presentation/tabs/games_tab.dart` (atualizando ao retornar de uma partida concluída) e integrar `NotificationOptInTile` em `apps/mobile/lib/features/shell/presentation/tabs/profile_tab.dart`

**Checkpoint**: Paciente visualiza a meta semanal em tempo real no Android e controla apenas o opt-in de lembretes.

---

## Phase 6: User Story 4 - Acompanhamento da Meta Semanal pelo Profissional no Painel Web (Priority: P2)

**Goal**: Exibir o progresso da meta semanal atual de cada paciente diretamente na listagem de pacientes do profissional na web ("2/3 esta semana", "Concluída" ou "Sem meta").

**Independent Test**: Abrir a tela de Pacientes na web como `PROFISSIONAL` com pacientes em diferentes estágios (sem meta, 1/3, 3/3 concluída) e confirmar a exibição correta sem degradação de performance.

### Tests for User Story 4

- [X] T039 [P] [US4] Criar teste unitário para `WeeklyGoalBadge` cobrindo estados "Sem meta", "1/3 esta semana" e "Meta concluída" em `apps/web/src/features/patients/components/weekly-goal-badge.test.tsx`

### Implementation for User Story 4

- [X] T040 [US4] Atualizar `PatientsService.listPatients` em `apps/api/src/patients/patients.service.ts` para carregar as configurações `PatientWeeklyGoal` e calcular o progresso semanal em lote (sem queries N+1) retornando `weeklyGoal` em cada item de `PatientsListResponse`
- [X] T041 [P] [US4] Criar componente reutilizável `WeeklyGoalBadge` (usando tokens semânticos do Design System e ícones Lucide) em `apps/web/src/features/patients/components/weekly-goal-badge.tsx`
- [X] T042 [US4] Exibir `WeeklyGoalBadge` para cada paciente listado em `apps/web/src/features/patients/components/patients-view.tsx` com ação direta para editar/configurar a meta no modal do paciente

**Checkpoint**: Profissional acompanha a adesão semanal de toda a carteira diretamente na tela de Pacientes.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verificação final de contratos, segurança, privacidade de logs, qualidade automatizada (CI) e validação end-to-end.

- [X] T043 Revisar logs estruturados em `apps/api/src/notifications/` garantindo ausência de tokens FCM completos, cabeçalhos `Authorization` ou dados clínicos sensíveis (Princípio VII da Constituição)
- [X] T044 [P] Executar suíte completa de validação TypeScript/Web/API (`pnpm --filter @fono/shared build && pnpm --filter @fono/shared test && pnpm --filter @fono/api typecheck && pnpm --filter @fono/api test && pnpm --filter @fono/web typecheck && pnpm --filter @fono/web test`)
- [X] T045 [P] Executar análise estática e testes do aplicativo Flutter (`flutter analyze` e `flutter test` em `apps/mobile`)
- [X] T046 Executar os cenários end-to-end documentados em `specs/008-weekly-goal-notifications/quickstart.md` (validação automatizada completa executada; validação com dispositivo Android físico + `google-services.json` pronta para staging/produção)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Sem dependências — iniciar imediatamente.
- **Phase 2 (Foundational)**: Depende da Phase 1 — **BLOQUEIA** todas as User Stories.
- **Phase 3 (US1 — P1)** e **Phase 4 (US2 — P1)**: Ambas dependem da Phase 2 e podem evoluir em paralelo (US1 foca em `patients` + Web; US2 foca em `notifications` + FCM + Scheduler + Mobile core).
- **Phase 5 (US3 — P2)**: Depende da Phase 2 e da conclusão de T028/T029 (controller de notificações + sync OpenAPI/Dart).
- **Phase 6 (US4 — P2)**: Depende da Phase 2 e da US1 (T015).
- **Phase 7 (Polish)**: Depende de todas as User Stories concluídas.

### Parallel Opportunities

- **Setup**: T002, T003 e T004 em paralelo após ou junto com T001.
- **Foundational**: T007, T008 e T009 em paralelo com T005/T006; T011 em paralelo com T012 após T010.
- **US1**: T013, T014 e T017 em paralelo.
- **US2**: T019, T020, T021, T022 e T023 em paralelo antes de T024–T028.
- **US3**: T031, T032 em paralelo; T036 e T037 em paralelo após T035.
- **US4**: T039 e T041 em paralelo com T040.

---

## Implementation Strategy

### MVP First (US1 + US2)
1. Completar Phase 1 (Setup) e Phase 2 (Foundational).
2. Completar Phase 3 (US1 — Profissional configura meta e horário na Web).
3. Completar Phase 4 (US2 — Backend calcula progresso e envia pushes progressivos + celebração no Android).
4. **Validar MVP**: Profissional já prescreve a rotina semanal e o paciente já recebe os pushes progressivos no Android.

### Incremental Delivery
5. Adicionar Phase 5 (US3 — Card de progresso semanal e switch de opt-in no Android).
6. Adicionar Phase 6 (US4 — Indicador semanal na listagem de pacientes do profissional na Web).
7. Finalizar Phase 7 (Polish, segurança, CI e validação do `quickstart.md`).
