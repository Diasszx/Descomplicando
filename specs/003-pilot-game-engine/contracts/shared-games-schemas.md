# Shared Contracts (Zod): `@fono/shared` — Módulo `games`

**Feature**: `003-pilot-game-engine`  
**Package**: `packages/shared/src/games/` (exportado em `packages/shared/src/index.ts`)

Todos os schemas seguem o Princípio I (Single Source of Truth) e Princípio II (TypeScript Zero-Any) da Constitution, aplicando sanitização `.trim()` em strings de entrada.

---

## 1. Enums (`games.enums.ts`)

- `GameMechanicTypeSchema`: `z.enum(['ASSOCIACAO', 'MEMORIA', 'SEQUENCIA'])`
- `GameRuntimeTypeSchema`: `z.enum(['INTERNAL', 'EXTERNAL_IFRAME'])`
- `GameCategoryThemeSchema`: `z.enum(['ROSE', 'EMERALD', 'PURPLE', 'BLUE', 'AMBER'])`
- `GameSessionOriginSchema`: `z.enum(['CLINICA_PRESENCIAL', 'CASA_REMOTO', 'TESTE_PROFISSIONAL_AUTONOMO'])`
- `GameSessionStatusSchema`: `z.enum(['IN_PROGRESS', 'COMPLETED', 'ABANDONED'])`
- `TherapeuticPlanStatusSchema`: `z.enum(['ACTIVE', 'PAUSED', 'COMPLETED'])`

---

## 2. Validação de Caminho Relativo de Mídia (`media-path.schema.ts`)

- `RelativeMediaPathSchema`:
  - `z.string().trim().min(1).max(300)`
  - Proíbe `..`, protocolo (`http://`, `https://`, `data:`, `javascript:`) e barra inicial `/` (exige caminho relativo limpo como `associacao-som-imagem/nivel-1/audio/bola.mp3`).

---

## 3. Configuração Tipada de Nível (`level-config.schema.ts`)

União discriminada por `mechanicType`:

### `SoundImageLevelConfigSchema` (`mechanicType: z.literal('ASSOCIACAO')`)
- `rounds`: array de 1 a 20 objetos `SoundImageRoundSchema` (no piloto: exatamente 5 rodadas por nível):
  - `stimulusId`: `z.string().trim().min(1).max(64)`
  - `stimulusLabel`: `z.string().trim().min(1).max(120)`
  - `audioPath`: `RelativeMediaPathSchema`
  - `correctOptionId`: `z.string().trim().min(1).max(64)`
  - `options`: array de 2 a 4 objetos `SoundImageOptionSchema`:
    - `optionId`: `z.string().trim().min(1).max(64)`
    - `label`: `z.string().trim().min(1).max(120)`
    - `imagePath`: `RelativeMediaPathSchema`
    - `imageAlt`: `z.string().trim().min(1).max(160)` (acessibilidade WCAG AA)
  - `.superRefine`: valida que `correctOptionId` existe em `options` e que os `optionId` são únicos na rodada.

- `GameLevelConfigSchema = z.discriminatedUnion('mechanicType', [SoundImageLevelConfigSchema])` *(extensível futuramente para `MEMORIA` e `SEQUENCIA`)*.

---

## 4. DTOs de Catálogo, Sessões e Tentativas (`games.schema.ts`)

- **`GameCatalogItemSchema`**:
  - `id`, `slug`, `name`, `description`, `categoryLabel`, `theme`, `coverImagePath`, `mechanicType`, `runtimeType`, `levelsCount`
- **`GameLevelDetailSchema`**:
  - `id`, `levelNumber`, `title`, `difficultyLabel`, `config: GameLevelConfigSchema`, `isUnlocked: boolean`, `isCompleted: boolean`
- **`GameDetailResponseSchema`**:
  - Campos do catálogo + `externalUrl: string | null` + `levels: GameLevelDetailSchema[]`
- **`StartGameSessionRequestSchema`**:
  - `gameId`: `z.string().uuid()`
  - `levelId`: `z.string().uuid()`
  - `patientId`: `z.string().uuid().optional()` *(aceito apenas para `PROFISSIONAL`; ignorado/rejeitado se enviado por `PACIENTE` ou `AUTONOMO`)*
- **`StartGameSessionResponseSchema`**:
  - `sessionId`, `gameId`, `levelId`, `patientId`, `origin`, `status: 'IN_PROGRESS'`, `startedAt`
- **`RecordGameAttemptRequestSchema`**:
  - `sequenceOrder`: `z.number().int().min(1)`
  - `roundNumber`: `z.number().int().min(1)`
  - `stimulusId`: `z.string().trim().min(1).max(64)`
  - `stimulusLabel`: `z.string().trim().min(1).max(120)`
  - `selectedOptionId`: `z.string().trim().min(1).max(64)`
  - `selectedOptionLabel`: `z.string().trim().min(1).max(120)`
  - `isCorrect`: `z.boolean()`
  - `reactionTimeMs`: `z.number().int().min(0).max(300000)`
- **`FinishGameSessionRequestSchema`**:
  - `status`: `z.enum(['COMPLETED', 'ABANDONED'])`
- **`GameSessionSummarySchema`**:
  - `id`, `gameId`, `gameName`, `gameSlug`, `levelId`, `levelNumber`, `levelTitle`, `patientId`, `patientName`, `origin`, `status`, `startedAt`, `endedAt`, `correctCount`, `errorCount`, `totalAttempts`, `durationSeconds`, `accuracyPercentage`
- **`GameSessionDetailSchema`**:
  - `GameSessionSummarySchema` + `attempts: GameAttemptResponseSchema[]`
- **`ClinicalPatientListItemSchema`** (para o Context Switcher do fonoaudiólogo):
  - `id`, `name`, `ageGroup`, `activePlanStatus`
- **Admin DTOs (`admin-games.schema.ts`)**:
  - `UpsertAdminGameRequestSchema`, `UpsertAdminGameLevelRequestSchema`, `AssignPatientPlanGamesRequestSchema`
