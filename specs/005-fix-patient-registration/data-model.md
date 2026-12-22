# Data Model: 005-fix-patient-registration

## Entidades Existentes Reutilizadas (Prisma / PostgreSQL)

### 1. `User` (`users`)
- `id`: UUID (PK)
- `firebaseUid`: String? (Unique) — preenchido com o UID retornado pelo Firebase Admin SDK
- `name`: String — nome sanitizado do paciente (2..120 chars)
- `email`: String (Unique) — normalizado (`trim().toLowerCase()`)
- `emailVerified`: Boolean — `true` na criação clínica pelo profissional
- `role`: `UserRole` — fixo `'PACIENTE'` (definido exclusivamente pelo servidor)
- `status`: `UserStatus` — `'ACTIVE'`
- `mustChangePassword`: Boolean — `true` (obriga troca de senha no primeiro acesso)
- `lastLoginAt`: DateTime? — atualizado no `POST /auth/sync`

### 2. `Professional` (`professionals`)
- `id`: UUID (PK)
- `userId`: UUID (Unique, FK → `users.id`)
- `professionalRegistration`: String — caso não exista perfil ainda para um usuário `PROFISSIONAL`, inicializado automaticamente com `'CRFa Pendente'`

### 3. `Patient` (`patients`)
- `id`: UUID (PK)
- `userId`: UUID (Unique, FK → `users.id`)
- `professionalId`: UUID (FK → `professionals.id`) — vínculo exclusivo com o profissional autenticado
- `name`: String — 2..120 chars
- `birthDate`: Date (`@db.Date`) — formato `YYYY-MM-DD`, não futura
- `ageGroup`: String — enumeração de faixa etária (`Infantil I (3-5)`, `Escolar (6-9)`, `Juvenil (10-14)`, `Adolescente/Adulto (15+)`)
- `deletedAt`: DateTime? — soft delete (`null` para ativos)

### 4. `TherapeuticPlan` (`therapeutic_plans`)
- `id`: UUID (PK)
- `patientId`: UUID (FK → `patients.id`)
- `professionalId`: UUID (FK → `professionals.id`)
- `startDate`: Date (`@db.Date`) — data atual da criação
- `status`: `TherapeuticPlanStatus` — `'ACTIVE'`
- `deletedAt`: DateTime?

### 5. `TherapeuticPlanGame` (`therapeutic_plan_games`)
- `planId`: UUID (FK → `therapeutic_plans.id`)
- `gameId`: UUID (FK → `games.id`) — validado como existente, `isActive: true` e `deletedAt: null`
- `releasedAt`: DateTime
- PK composta: `[planId, gameId]`

## Contratos Zod Compartilhados (`packages/shared/src/patients/patients.schema.ts`)

- `PATIENT_AGE_GROUPS`: `['Infantil I (3-5)', 'Escolar (6-9)', 'Juvenil (10-14)', 'Adolescente/Adulto (15+)']`
- `CreatePatientRequestSchema`:
  - `name`: `SanitizedNameSchema` (2..120 chars, sem HTML)
  - `birthDate`: string `YYYY-MM-DD`, data real válida, não futura (`<= hoje`) e não anterior a `1900-01-01`
  - `ageGroup`: `PatientAgeGroupSchema`
  - `email`: `NormalizedEmailSchema`
  - `temporaryPassword`: `PasswordSchema` (8..128 chars, 1 maiúscula e 1 minúscula)
  - `gameIds`: `z.array(z.string().uuid()).min(1)` (deduplicado via transform ou validado)
- `PatientReleasedGameSchema`:
  - `id`: UUID
  - `slug`: string
  - `name`: string
  - `categoryLabel`: string
  - `mechanicType`: `GameMechanicTypeSchema`
  - `levelsCount`: int >= 0
- `PatientSummarySchema`:
  - `id`: UUID
  - `userId`: UUID
  - `name`: string
  - `email`: string
  - `birthDate`: string (`YYYY-MM-DD`)
  - `ageGroup`: string
  - `activePlanId`: UUID | null
  - `activePlanStatus`: `TherapeuticPlanStatusSchema` | null
  - `lastLoginAt`: string datetime | null
  - `createdAt`: string datetime
  - `releasedGames`: `PatientReleasedGameSchema[]`
- `PatientsListResponseSchema`: `{ items: PatientSummarySchema[] }`
- `CreatePatientResponseSchema`: `{ patient: PatientSummarySchema }`
