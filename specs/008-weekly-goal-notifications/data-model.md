# Data Model: Metas Semanais e Notificações Push no Android

**Feature**: `008-weekly-goal-notifications`  
**Date**: 2026-12-22

---

## Novos Enums (Prisma / PostgreSQL)

### `NotificationPlatform`
- `ANDROID`
- `IOS`
- `WEB`

### `NotificationDispatchKind`
- `DAILY_REMINDER` — lembrete agendado no dia/horário configurado pelo profissional
- `GOAL_COMPLETED` — celebração única semanal quando o paciente atinge 100% da meta

### `NotificationDispatchStatus`
- `SENT` — enviado com sucesso ao provedor de push (FCM)
- `SKIPPED` — ignorado (ex.: sem token ativo ou paciente desabilitou notificações)
- `FAILED` — falha no envio ao provedor de push

---

## Novas Entidades (Prisma / PostgreSQL)

### 1. `PatientWeeklyGoal` (`patient_weekly_goals`)
Representa a configuração de meta semanal e lembretes atribuída pelo profissional a um paciente. Relação **1:1** com `Patient`.

| Campo | Tipo Prisma | Restrições / Validação | Descrição |
|---|---|---|---|
| `id` | `String @id @default(uuid())` | UUID v4 | Identificador único |
| `patientId` | `String @unique @map("patient_id")` | FK -> `Patient.id` (`onDelete: Cascade`) | Paciente dono da meta |
| `daysOfWeek` | `Int[] @map("days_of_week")` | Valores únicos ordenados em `1..7` (1=Seg, 2=Ter, 3=Qua, 4=Qui, 5=Sex, 6=Sáb, 7=Dom); tamanho `0..7` | Dias da semana selecionados pelo profissional. `daysOfWeek.length` deriva a meta semanal (`targetDaysPerWeek`) |
| `reminderTime` | `String? @db.VarChar(5) @map("reminder_time")` | Formato estrito `HH:mm` (`00:00`–`23:59`); **obrigatório** quando `daysOfWeek.length > 0`, `null` quando desativado | Horário único de disparo dos lembretes |
| `timezone` | `String @default("America/Sao_Paulo") @db.VarChar(64)` | IANA timezone válido | Fuso horário de referência para dia calendário, virada de semana e disparo |
| `isEnabled` | `Boolean @default(false) @map("is_enabled")` | Derivado de `daysOfWeek.length > 0` | Indica se o profissional manteve meta semanal ativa |
| `patientNotificationsEnabled` | `Boolean @default(true) @map("patient_notifications_enabled")` | Controlável apenas pelo paciente no app Android | Preferência opt-in/opt-out do paciente sem alterar a meta do profissional |
| `createdAt` | `DateTime @default(now()) @map("created_at")` | — | Timestamp de criação |
| `updatedAt` | `DateTime @updatedAt @map("updated_at")` | — | Timestamp da última atualização |

**Índices**:
- `@@index([isEnabled, reminderTime])` — otimiza consulta do scheduler por minuto.

**Regras de Validação (Zod em `packages/shared`)**:
- `daysOfWeek`: array de inteiros `1..7`, deduplicado e ordenado ascendentemente.
- Se `daysOfWeek.length > 0`: `reminderTime` MUST estar preenchido e casar com `/^([01]\d|2[0-3]):[0-5]\d$/`.
- Se `daysOfWeek.length === 0`: `isEnabled = false` e `reminderTime` é normalizado para `null`.

---

### 2. `NotificationDeviceToken` (`notification_device_tokens`)
Representa dispositivos autenticados registrados para recebimento de push notifications. Relação **N:1** com `User`.

| Campo | Tipo Prisma | Restrições / Validação | Descrição |
|---|---|---|---|
| `id` | `String @id @default(uuid())` | UUID v4 | Identificador único |
| `userId` | `String @map("user_id")` | FK -> `User.id` (`onDelete: Cascade`) | Usuário proprietário do token |
| `token` | `String @unique @db.VarChar(512)` | Não vazio, min 20, max 512 chars | Token de registro FCM do dispositivo |
| `platform` | `NotificationPlatform @default(ANDROID)` | Enum (`ANDROID`, `IOS`, `WEB`) | Plataforma do aparelho |
| `deviceLabel` | `String? @db.VarChar(120) @map("device_label")` | Opcional, sanitizado | Rótulo amigável do aparelho (ex.: modelo Android) |
| `isActive` | `Boolean @default(true) @map("is_active")` | — | Indica se o token está ativo para envio |
| `lastSeenAt` | `DateTime @default(now()) @map("last_seen_at")` | — | Última sincronização/login do dispositivo |
| `revokedAt` | `DateTime? @map("revoked_at")` | — | Data de desativação (logout ou token inválido FCM) |
| `createdAt` | `DateTime @default(now()) @map("created_at")` | — | Timestamp de criação |
| `updatedAt` | `DateTime @updatedAt @map("updated_at")` | — | Timestamp da última atualização |

**Índices**:
- `@@index([userId, platform, isActive])` — busca rápida de tokens Android ativos de um paciente.

**Transições de Estado**:
- **Registro/Re-login (`PUT /notifications/devices`)**: upsert por `token` reatribuindo `userId` ao usuário autenticado atual (trata troca de conta no mesmo aparelho), definindo `isActive: true`, `revokedAt: null`, `lastSeenAt: now()`.
- **Logout (`DELETE /notifications/devices`)**: marca `isActive: false`, `revokedAt: now()` para o par `(userId, token)`.
- **Erro permanente FCM (`registration-token-not-registered` / `invalid-registration-token`)**: marca `isActive: false`, `revokedAt: now()` automaticamente.

---

### 3. `NotificationDispatchLog` (`notification_dispatch_logs`)
Registro auditável e mecanismo de **idempotência** dos disparos de push (sem armazenar dados clínicos sensíveis). Relação **N:1** com `Patient`.

| Campo | Tipo Prisma | Restrições / Validação | Descrição |
|---|---|---|---|
| `id` | `String @id @default(uuid())` | UUID v4 | Identificador único |
| `patientId` | `String @map("patient_id")` | FK -> `Patient.id` (`onDelete: Cascade`) | Paciente destinatário |
| `kind` | `NotificationDispatchKind` | `DAILY_REMINDER` ou `GOAL_COMPLETED` | Tipo de notificação |
| `weekKey` | `String @db.VarChar(10) @map("week_key")` | Formato ISO `YYYY-Www` (ex.: `2026-W52`) | Semana de referência (segunda a domingo) |
| `referenceDate` | `String @db.VarChar(10) @map("reference_date")` | `YYYY-MM-DD` para `DAILY_REMINDER`, `'WEEK'` para `GOAL_COMPLETED` | Chave temporal de deduplicação |
| `status` | `NotificationDispatchStatus` | `SENT`, `SKIPPED`, `FAILED` | Resultado do disparo |
| `targetCount` | `Int @map("target_count")` | `1..7` | Meta semanal vigente no disparo |
| `remainingCount` | `Int @map("remaining_count")` | `0..7` | Dias restantes no momento do disparo |
| `errorCode` | `String? @db.VarChar(120) @map("error_code")` | Opcional, nunca contém PII/token | Código técnico de erro FCM (se `FAILED`) |
| `sentAt` | `DateTime @default(now()) @map("sent_at")` | — | Momento do processamento |

**Constraints e Índices**:
- `@@unique([patientId, kind, weekKey, referenceDate])` — **garante idempotência atômica no banco**: no máximo 1 `DAILY_REMINDER` por paciente/dia e no máximo 1 `GOAL_COMPLETED` por paciente/semana.
- `@@index([patientId, weekKey])`

---

## Projeção Calculada: `WeeklyGoalProgress` (DTO compartilhado em `packages/shared`)

Não precisa ser tabela persistida; é derivada em tempo real a partir de `PatientWeeklyGoal` + `GameSession` (`origin = 'CASA_REMOTO'`, `status = 'COMPLETED'`, `deletedAt = null`):

- `isEnabled: boolean`
- `daysOfWeek: number[]` (`1..7`)
- `reminderTime: string | null` (`HH:mm`)
- `timezone: string`
- `targetDaysPerWeek: number` (`0..7`, igual a `daysOfWeek.length`)
- `completedDaysThisWeek: number` (`0..7`, total de datas calendário distintas na semana atual)
- `remainingDaysThisWeek: number` (`Math.max(0, targetDaysPerWeek - completedDaysThisWeek)`)
- `isGoalMetThisWeek: boolean` (`targetDaysPerWeek > 0 && completedDaysThisWeek >= targetDaysPerWeek`)
- `completedToday: boolean` (se existe sessão domiciliar concluída na data calendário local atual)
- `completedDatesThisWeek: string[]` (`YYYY-MM-DD[]`)
- `weekStartDate: string` (`YYYY-MM-DD`, segunda-feira da semana atual)
- `weekEndDate: string` (`YYYY-MM-DD`, domingo da semana atual)
- `patientNotificationsEnabled: boolean`
