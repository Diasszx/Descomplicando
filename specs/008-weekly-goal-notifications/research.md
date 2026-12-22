# Phase 0 Research: Metas Semanais e Notificações Push no Android

**Feature**: `008-weekly-goal-notifications`  
**Date**: 2026-12-22

---

## Decision 1: Motor de Entrega de Push Notifications no Android

- **Decision**: Utilizar **Firebase Cloud Messaging (FCM)** via `firebase-admin/messaging` no backend (`apps/api`) combinado com `firebase_messaging` + `flutter_local_notifications` no aplicativo Android (`apps/mobile`).
- **Rationale**:
  - A Constituição do FonoGames (v2.4.0) já define `firebase_messaging` + `flutter_local_notifications` como stack oficial do `apps/mobile` e `firebase-admin` (`^13.10.0`) já está instalado e autenticado em `apps/api/src/auth/firebase-admin.service.ts`.
  - O envio server-driven via FCM garante que as mensagens reflitam o estado real e atualizado do banco de dados no momento exato do disparo (ex.: cancelar o push se o paciente jogou 10 minutos antes em outro dispositivo ou se o profissional alterou a meta no painel web).
  - `flutter_local_notifications` é necessário no Android para exibir o heads-up notification quando o app está em primeiro plano (foreground) e para declarar explicitamente o canal de notificação Android (`fono_weekly_goal`, importância `high`).
- **Alternatives considered**:
  - *Apenas agendamento local no celular (`flutter_local_notifications` scheduled)*: rejeitado porque não sincroniza automaticamente quando o profissional altera dias/horário na web sem o paciente abrir o app, nem calcula dinamicamente o texto progressivo ("faltam 2", "falta 1") de forma confiável se o paciente jogar em outro dispositivo ou se a semana virar offline.
  - *Serviço externo de push (OneSignal / Expo Push)*: rejeitado por introduzir novo fornecedor, custos e divergência da Constituição (que já adota Firebase).

---

## Decision 2: Agendamento de Disparos no Backend (Scheduler + Idempotência)

- **Decision**: Utilizar `@nestjs/schedule` rodando um job a cada minuto (`@Cron(CronExpression.EVERY_MINUTE)`) dentro do `NotificationsModule` em `apps/api`, controlado por variável de ambiente `NOTIFICATIONS_SCHEDULER_ENABLED` (default `true` em runtime, `false` em testes automatizados), com janela de tolerância de até 5 minutos e idempotência garantida por chave única no PostgreSQL (`NotificationDispatchLog`).
- **Rationale**:
  - A API roda em serviço contínuo (Render / container Node.js) sem infraestrutura extra de Redis/BullMQ hoje. `@nestjs/schedule` mantém a arquitetura simples, sem novas dependências de infraestrutura.
  - A janela de tolerância de 5 minutos (ex.: se um minuto atrasar por restart ou cold start, ainda dispara dentro do SLA de 5 minutos definido em `SC-003`) combinada com a constraint única `(patientId, kind, weekKey, referenceDate)` em `notification_dispatch_logs` garante **exatamente-uma-vez** (at-most-once delivery por dia/semana), mesmo em cenários de múltiplas instâncias ou reinicializações.
- **Alternatives considered**:
  - *BullMQ + Redis*: rejeitado por adicionar um serviço gerenciado extra (Redis) desnecessário para a escala atual de lembretes clínicos por minuto.
  - *Cron externo HTTP (GitHub Actions / Render Cron)*: alternativa viável no futuro caso a API migre para serverless; para o deploy atual em container contínuo, `@nestjs/schedule` é mais imediato e testável, e a lógica do serviço (`processDueReminders(now)`) permanece desacoplada do decorador `@Cron` para permitir acionamento externo no futuro se necessário.

---

## Decision 3: Cálculo de Semana, Fuso Horário e Crédito Diário (1x/dia)

- **Decision**: Calcular janelas semanais (segunda-feira 00:00 a domingo 23:59:59.999) e datas calendário (`YYYY-MM-DD`) no fuso horário `America/Sao_Paulo` (armazenado por registro de meta com default `'America/Sao_Paulo'`) usando a API nativa `Intl.DateTimeFormat` do Node.js 22+ (sem adicionar biblioteca externa de datas).
- **Rationale**:
  - Node.js 22+ possui suporte completo a IANA timezones via `Intl.DateTimeFormat('en-CA', { timeZone, ... })`, eliminando dependências extras (`luxon`/`dayjs-timezone`) e lidando corretamente com fusos horários sem bugs de offset manual.
  - A contabilização consulta `game_sessions` com `patientId = X`, `origin = 'CASA_REMOTO'`, `status = 'COMPLETED'`, `deletedAt = null` e `endedAt` dentro da semana corrente, extraindo o conjunto (`Set`) de datas locais `YYYY-MM-DD` distintas. Isso garante naturalmente o teto de 1 crédito por dia calendário e contagem retroativa caso o profissional configure a meta no meio da semana.
- **Alternatives considered**:
  - *Tabela separada de "créditos diários" preenchida só no evento de término*: rejeitado porque não contabilizaria retroativamente sessões já feitas na semana atual antes de o profissional ativar a meta (Assumptions da spec) e duplicaria fonte da verdade com `game_sessions`.

---

## Decision 4: Integração com Cadastro/Edição de Pacientes (Web + Shared + OpenAPI)

- **Decision**: Incorporar o objeto opcional `weeklyGoal` (`{ daysOfWeek: number[], reminderTime: string | null }`) diretamente nos contratos `CreatePatientRequestSchema` e `UpdatePatientRequestSchema`, e incluir `weeklyGoal` (configuração + progresso da semana atual) no `PatientSummarySchema` em `packages/shared`. Criar endpoints dedicados sob `/notifications/*` para o fluxo do app Android (`PUT /notifications/devices`, `DELETE /notifications/devices`, `GET /notifications/weekly-goal/me`, `PATCH /notifications/weekly-goal/me/preferences`).
- **Rationale**:
  - No painel web, o profissional já cria e edita pacientes em `PatientModal` e visualiza a lista em `PatientsView`. Embutir `weeklyGoal` no fluxo de paciente evita múltiplas requisições encadeadas e garante atomicidade transacional (criar paciente + meta em uma única transação Prisma).
  - Para o app Android (`PACIENTE`), endpoints dedicados em `/notifications/*` respeitam o princípio de menor privilégio (paciente nunca acessa rotas de carteira clínica `/patients`) e são exportados no `apps/api/openapi.json` para geração automática via `swagger_parser` em Dart.
- **Alternatives considered**:
  - *Endpoint separado `PUT /patients/:id/weekly-goal` chamado após criar/editar paciente*: rejeitado para o formulário principal porque criaria estado parcial se a segunda requisição falhasse; ainda assim, a lógica de persistência ficará isolada em `WeeklyGoalService` para fácil reutilização.

---

## Decision 5: Permissões Android 13+ e Navegação ao Tocar na Notificação

- **Decision**: Declarar `<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />` e `<meta-data android:name="com.google.firebase.messaging.default_notification_channel_id" android:value="fono_weekly_goal" />` no `AndroidManifest.xml`, solicitar permissão em runtime após autenticação do paciente no Android, registrar o token FCM via `PUT /notifications/devices`, revogá-lo no logout via `DELETE /notifications/devices`, e tratar `getInitialMessage()` + `onMessageOpenedApp` + tap da notificação local direcionando o `GoRouter` para `/shell` (aba Jogos).
- **Rationale**:
  - No Android 13+ (API 33+), `POST_NOTIFICATIONS` é permissão em tempo de execução obrigatória; sem ela, notificações são silenciosamente descartadas pelo SO.
  - Desvincular o token no logout impede vazamento de notificações quando um responsável ou clínica troca de conta no mesmo aparelho.
  - O payload FCM carrega apenas `data: { type: 'weekly_goal', route: '/shell' }` e texto lúdico genérico, garantindo total conformidade com a regra de privacidade clínica na tela bloqueada (`FR-016`).
- **Alternatives considered**:
  - *Deep link externo via URI scheme customizado*: desnecessário para v1, pois o `GoRouter` interno já gerencia `/shell` e a aba inicial de jogos (`PatientShellPage`).
