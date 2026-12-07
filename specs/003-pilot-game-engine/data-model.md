# Data Model: Motor de Jogos e Jogo Piloto (Associação Som-Imagem)

**Feature**: `003-pilot-game-engine`  
**Date**: 2026-12-06  
**Database**: PostgreSQL + Prisma ORM (UUIDs, `snake_case` em tabelas/colunas, soft delete em registros clínicos)

---

## 1. Visão Geral (ER Diagram)

```mermaid
erDiagram
    User ||--o| Professional : "possui perfil"
    User ||--o| Patient : "possui perfil"
    User ||--o{ GameSession : "executa (teste/autonomo)"

    Professional ||--o{ Patient : "gerencia"
    Professional ||--o{ TherapeuticPlan : "prescreve"

    Patient ||--o{ TherapeuticPlan : "possui"
    Patient ||--o{ GameSession : "atendido em"

    TherapeuticArea ||--o{ Skill : "contem"
    Skill ||--o{ TherapeuticObjective : "contem"
    TherapeuticObjective ||--o{ Exercise : "vincula"

    Exercise ||--o{ GameExercise : "associado a"
    Game ||--o{ GameExercise : "implementa"
    Game ||--o{ GameLevel : "possui niveis"
    Game ||--o{ TherapeuticPlanGame : "liberado em"
    TherapeuticPlan ||--o{ TherapeuticPlanGame : "contem jogos"

    Game ||--o{ GameSession : "jogado em"
    GameLevel ||--o{ GameSession : "nivel jogado"
    GameSession ||--o{ GameSessionAttempt : "registra tentativas 1:N"
```

---

## 2. Enums

- `GameMechanicType`: `ASSOCIACAO`, `MEMORIA`, `SEQUENCIA`
- `GameRuntimeType`: `INTERNAL`, `EXTERNAL_IFRAME`
- `GameCategoryTheme`: `ROSE`, `EMERALD`, `PURPLE`, `BLUE`, `AMBER`
- `TherapeuticPlanStatus`: `ACTIVE`, `PAUSED`, `COMPLETED`
- `GameSessionOrigin`: `CLINICA_PRESENCIAL`, `CASA_REMOTO`, `TESTE_PROFISSIONAL_AUTONOMO`
- `GameSessionStatus`: `IN_PROGRESS`, `COMPLETED`, `ABANDONED`

---

## 3. Entidades (Prisma / PostgreSQL)

### 3.1 Perfis Clínicos Mínimos (Vínculo com `User` existente)

- **`Professional`** (`professionals`):
  - `id`: `String @id @default(uuid())`
  - `userId`: `String @unique @map("user_id")` → FK `users(id)`
  - `professionalRegistration`: `String @map("professional_registration")` (ex.: CRFa)
  - `phone`: `String?`
  - `deletedAt`: `DateTime? @map("deleted_at")`
  - `createdAt` / `updatedAt`

- **`Patient`** (`patients`):
  - `id`: `String @id @default(uuid())`
  - `userId`: `String @unique @map("user_id")` → FK `users(id)`
  - `professionalId`: `String @map("professional_id")` → FK `professionals(id)`
  - `name`: `String`
  - `birthDate`: `DateTime @db.Date @map("birth_date")`
  - `ageGroup`: `String @map("age_group")` (ex.: `"Infantil I"`, `"Escolar"`)
  - `deletedAt`: `DateTime? @map("deleted_at")`
  - `createdAt` / `updatedAt`
  - **Índices**: `@@index([professionalId, deletedAt])`

---

### 3.2 Matriz Terapêutica Base

- **`TherapeuticArea`** (`therapeutic_areas`): `id (uuid)`, `name (@unique)`, `createdAt`, `updatedAt`
- **`Skill`** (`skills`): `id (uuid)`, `areaId` → FK `therapeutic_areas(id)`, `name`, `createdAt`, `updatedAt` (`@@unique([areaId, name])`)
- **`TherapeuticObjective`** (`therapeutic_objectives`): `id (uuid)`, `skillId` → FK `skills(id)`, `description`, `createdAt`, `updatedAt`
- **`Exercise`** (`exercises`): `id (uuid)`, `objectiveId` → FK `therapeutic_objectives(id)`, `name`, `description?`, `createdAt`, `updatedAt`

---

### 3.3 Catálogo de Jogos e Níveis

- **`Game`** (`games`):
  - `id`: `String @id @default(uuid())`
  - `slug`: `String @unique` (ex.: `"associacao-som-imagem"` — chave de resolução no `GAME_ENGINE_REGISTRY`)
  - `name`: `String`
  - `description`: `String?`
  - `categoryLabel`: `String @map("category_label")` (ex.: `"Discriminação Auditiva"`)
  - `theme`: `GameCategoryTheme @default(EMERALD)` (mapeia para os tokens do `GameCard`)
  - `coverImagePath`: `String? @map("cover_image_path")` (caminho relativo no Supabase Storage)
  - `mechanicType`: `GameMechanicType @map("mechanic_type")`
  - `runtimeType`: `GameRuntimeType @default(INTERNAL) @map("runtime_type")`
  - `externalUrl`: `String? @map("external_url")` (reservado para futuro `EXTERNAL_IFRAME`)
  - `isActive`: `Boolean @default(true) @map("is_active")`
  - `deletedAt`: `DateTime? @map("deleted_at")`
  - `createdAt` / `updatedAt`
  - **Índices**: `@@index([isActive, deletedAt])`

- **`GameExercise`** (`game_exercises`):
  - `gameId`: `String @map("game_id")` → FK `games(id)`
  - `exerciseId`: `String @map("exercise_id")` → FK `exercises(id)`
  - `@@id([gameId, exerciseId])`

- **`GameLevel`** (`game_levels`):
  - `id`: `String @id @default(uuid())`
  - `gameId`: `String @map("game_id")` → FK `games(id)`
  - `levelNumber`: `Int @map("level_number")` (1, 2, 3...)
  - `title`: `String` (ex.: `"Nível 1 - Fácil"`)
  - `difficultyLabel`: `String @map("difficulty_label")` (ex.: `"2 opções"`)
  - `config`: `Json` (validado estritamente por Zod discriminado por `Game.mechanicType`; contém apenas caminhos relativos de áudio/imagem)
  - `isActive`: `Boolean @default(true) @map("is_active")`
  - `createdAt` / `updatedAt`
  - **Constraints**: `@@unique([gameId, levelNumber])`

---

### 3.4 Prescrição (Liberação por Jogo Inteiro)

- **`TherapeuticPlan`** (`therapeutic_plans`):
  - `id`: `String @id @default(uuid())`
  - `patientId`: `String @map("patient_id")` → FK `patients(id)`
  - `professionalId`: `String @map("professional_id")` → FK `professionals(id)`
  - `startDate`: `DateTime @db.Date @map("start_date")`
  - `status`: `TherapeuticPlanStatus @default(ACTIVE)`
  - `deletedAt`: `DateTime? @map("deleted_at")`
  - `createdAt` / `updatedAt`
  - **Índices**: `@@index([patientId, status, deletedAt])`, `@@index([professionalId, deletedAt])`

- **`TherapeuticPlanGame`** (`therapeutic_plan_games`):
  - `planId`: `String @map("plan_id")` → FK `therapeutic_plans(id)`
  - `gameId`: `String @map("game_id")` → FK `games(id)`
  - `releasedAt`: `DateTime @default(now()) @map("released_at")`
  - `@@id([planId, gameId])`
  - *(Nota: libera o jogo inteiro; o desbloqueio sequencial dos níveis para o `PACIENTE` é computado a partir das sessões concluídas.)*

---

### 3.5 Sessões de Jogo e Telemetria Granular 1:N

- **`GameSession`** (`game_sessions`):
  - `id`: `String @id @default(uuid())`
  - `patientId`: `String? @map("patient_id")` → FK `patients(id)` (preenchido em `CLINICA_PRESENCIAL` e `CASA_REMOTO`)
  - `executedByUserId`: `String @map("executed_by_user_id")` → FK `users(id)` (quem estava autenticado executando a partida: profissional, paciente ou autônomo)
  - `gameId`: `String @map("game_id")` → FK `games(id)`
  - `levelId`: `String @map("level_id")` → FK `game_levels(id)`
  - `origin`: `GameSessionOrigin`
  - `status`: `GameSessionStatus @default(IN_PROGRESS)`
  - `startedAt`: `DateTime @default(now()) @map("started_at")`
  - `endedAt`: `DateTime? @map("ended_at")`
  - `correctCount`: `Int @default(0) @map("correct_count")`
  - `errorCount`: `Int @default(0) @map("error_count")`
  - `totalAttempts`: `Int @default(0) @map("total_attempts")`
  - `durationSeconds`: `Int @default(0) @map("duration_seconds")`
  - `accuracyPercentage`: `Decimal @default(0) @db.Decimal(5, 2) @map("accuracy_percentage")`
  - `deletedAt`: `DateTime? @map("deleted_at")`
  - `createdAt` / `updatedAt`
  - **Índices**:
    - `@@index([patientId, gameId, levelId, status, deletedAt])` (acelera checagem de desbloqueio sequencial e prontuário)
    - `@@index([executedByUserId, startedAt])` (acelera histórico do autônomo/teste do profissional)

- **`GameSessionAttempt`** (`game_session_attempts`):
  - `id`: `String @id @default(uuid())`
  - `sessionId`: `String @map("session_id")` → FK `game_sessions(id) onDelete: Cascade`
  - `sequenceOrder`: `Int @map("sequence_order")` (1, 2, 3... crescente dentro da sessão)
  - `roundNumber`: `Int @map("round_number")` (1..5)
  - `stimulusId`: `String @map("stimulus_id")` (ex.: `"bola"`)
  - `stimulusLabel`: `String @map("stimulus_label")` (ex.: `"Bola"`)
  - `selectedOptionId`: `String @map("selected_option_id")`
  - `selectedOptionLabel`: `String @map("selected_option_label")`
  - `isCorrect`: `Boolean @map("is_correct")`
  - `reactionTimeMs`: `Int @map("reaction_time_ms")`
  - `createdAt`: `DateTime @default(now()) @map("created_at")`
  - **Constraints**: `@@unique([sessionId, sequenceOrder])` (garante idempotência contra duplo clique/retry)

---

## 4. Regras de Integridade e Transições de Estado

### Transições válidas de `GameSession.status`
- `IN_PROGRESS` → `COMPLETED` (via `PATCH /games/sessions/:id/finish` com `status: 'COMPLETED'`)
- `IN_PROGRESS` → `ABANDONED` (via `PATCH /games/sessions/:id/finish` com `status: 'ABANDONED'`)
- `COMPLETED` e `ABANDONED` são **estados terminais**:
  - Novas tentativas em sessão já encerrada retornam `409 Conflict`.
  - Chamada repetida de `finish` com o mesmo status terminal é tratada de forma idempotente (retorna a sessão já encerrada com `200 OK`); chamada tentando mudar `COMPLETED` para `ABANDONED` (ex.: `pagehide` tardio) **não sobrescreve** `COMPLETED`.

### Invariantes de Origem e Contexto
- `CLINICA_PRESENCIAL`: `executedByUser.role === PROFISSIONAL` + `patientId != null` (validado contra carteira ativa do profissional).
- `CASA_REMOTO`: `executedByUser.role === PACIENTE` + `patientId === pacienteDoUsuario` + jogo presente em `TherapeuticPlan` `ACTIVE` + nível desbloqueado sequencialmente.
- `TESTE_PROFISSIONAL_AUTONOMO`: (`executedByUser.role === PROFISSIONAL` sem `patientId`) OU `executedByUser.role === AUTONOMO` (sempre `patientId === null`).
