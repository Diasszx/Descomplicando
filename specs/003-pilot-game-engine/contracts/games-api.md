# API Contracts: Backend REST (`apps/api`) — Módulo de Jogos e Sessões

**Feature**: `003-pilot-game-engine`  
**Auth & Guards**: Todas as rotas usam `FirebaseAuthGuard` + `SessionReadyGuard` + `RolesGuard` + `@CurrentUser()`. Identidade (`userId`, `role`) é sempre lida do PostgreSQL.

---

## 1. Catálogo e Detalhes de Jogos

### `GET /games`
- **Roles**: `ADMIN`, `PROFISSIONAL`, `PACIENTE`, `AUTONOMO`
- **Comportamento**:
  - `PACIENTE`: retorna apenas jogos ativos vinculados a um `TherapeuticPlan` com `status = ACTIVE` e `deletedAt = null` do paciente.
  - `PROFISSIONAL`, `AUTONOMO`, `ADMIN`: retorna todos os jogos ativos (`isActive = true`, `deletedAt = null`).
- **Response `200 OK`**: `{ items: GameCatalogItem[] }`

### `GET /games/:slug`
- **Roles**: `ADMIN`, `PROFISSIONAL`, `PACIENTE`, `AUTONOMO`
- **Query opcional**: `?patientId=<uuid>` (apenas para `PROFISSIONAL` visualizar níveis concluídos do paciente em contexto; valida pertencimento à carteira ativa — `403` se não pertencer).
- **Comportamento**:
  - Se `PACIENTE` e o jogo não estiver liberado no plano ativo → `403 Forbidden`.
  - Calcula `isUnlocked` e `isCompleted` em cada nível:
    - `PACIENTE`: `levelNumber === 1` desbloqueado; `levelNumber > 1` desbloqueado somente se nível `levelNumber - 1` possuir sessão `COMPLETED` desse paciente.
    - `PROFISSIONAL` e `AUTONOMO`: todos os níveis ativos retornam `isUnlocked = true`.
- **Response `200 OK`**: `GameDetailResponse`
- **Errors**: `403 Forbidden`, `404 Not Found`

---

## 2. Contexto Clínico do Profissional (Context Switcher)

### `GET /patients/context-options`
- **Roles**: `PROFISSIONAL`
- **Comportamento**: Lista apenas pacientes ativos (`deletedAt = null`) vinculados ao `professionalId` do usuário autenticado.
- **Response `200 OK`**: `{ items: ClinicalPatientListItem[] }`

---

## 3. Ciclo de Vida de Sessões e Telemetria 1:N

### `POST /games/sessions`
- **Roles**: `PROFISSIONAL`, `PACIENTE`, `AUTONOMO`
- **Body**: `StartGameSessionRequestSchema` (`{ gameId, levelId, patientId? }`)
- **Regras de Autorização e Integridade**:
  - `PACIENTE`:
    - Rejeita se `patientId` vier preenchido para outro paciente (`403`).
    - Verifica jogo liberado em plano `ACTIVE` (`403` se não liberado).
    - Verifica desbloqueio sequencial do `levelNumber` (`403` se bloqueado).
    - Define `origin = CASA_REMOTO` e `patientId = pacienteDoUsuario.id`.
  - `PROFISSIONAL`:
    - Se `patientId` presente: verifica se `patient.professionalId === currentProfessional.id && deletedAt === null` (`403` contra IDOR). Define `origin = CLINICA_PRESENCIAL`.
    - Se `patientId` ausente: define `origin = TESTE_PROFISSIONAL_AUTONOMO`, `patientId = null`.
  - `AUTONOMO`:
    - Rejeita se `patientId` vier preenchido (`403`).
    - Define `origin = TESTE_PROFISSIONAL_AUTONOMO`, `patientId = null`.
- **Response `201 Created`**: `StartGameSessionResponse`

### `POST /games/sessions/:sessionId/attempts`
- **Roles**: `PROFISSIONAL`, `PACIENTE`, `AUTONOMO`
- **Body**: `RecordGameAttemptRequestSchema`
- **Regras**:
  - Valida que `session.executedByUserId === currentUser.id` (`403` se pertencer a outro usuário).
  - Se `session.status !== IN_PROGRESS` → `409 Conflict`.
  - Idempotente por `(sessionId, sequenceOrder)`: se já existir a mesma tentativa, retorna `200 OK` com o registro existente sem duplicar.
- **Response `201 Created` (ou `200 OK` se idempotente)**: `GameAttemptResponse`

### `PATCH /games/sessions/:sessionId/finish`
- **Roles**: `PROFISSIONAL`, `PACIENTE`, `AUTONOMO`
- **Body**: `FinishGameSessionRequestSchema` (`{ status: 'COMPLETED' | 'ABANDONED' }`)
- **Regras**:
  - Valida que `session.executedByUserId === currentUser.id` (`403` se de outro usuário).
  - Se já estiver `COMPLETED`, nunca rebaixa para `ABANDONED` (retorna `200 OK` preservando `COMPLETED`).
  - Se já estiver `ABANDONED` e receber `ABANDONED`, retorna `200 OK` idempotentemente.
  - Recalcula no servidor a partir das tentativas persistidas:
    - `correctCount`, `errorCount`, `totalAttempts = correctCount + errorCount`
    - `accuracyPercentage = totalAttempts > 0 ? round((correctCount / totalAttempts) * 100, 2) : 0`
    - `durationSeconds = max(0, floor((endedAt - startedAt) / 1000))`
- **Response `200 OK`**: `GameSessionSummary`

### `GET /games/sessions/history`
- **Roles**: `PROFISSIONAL`, `PACIENTE`, `AUTONOMO`
- **Query**: `?patientId=<uuid>&limit=20`
- **Regras**:
  - `PROFISSIONAL` com `patientId`: valida carteira ativa (`403` contra IDOR) e retorna sessões daquele paciente (presenciais + domiciliares).
  - `PROFISSIONAL` sem `patientId`: retorna sessões do perfil de testes (`origin = TESTE_PROFISSIONAL_AUTONOMO` e `executedByUserId = currentUser.id`).
  - `PACIENTE`: retorna exclusivamente suas próprias sessões (`patientId = pacienteDoUsuario.id`).
  - `AUTONOMO`: retorna exclusivamente suas próprias sessões (`executedByUserId = currentUser.id`).
- **Response `200 OK`**: `{ items: GameSessionSummary[] }`

### `GET /games/sessions/:sessionId`
- **Roles**: `PROFISSIONAL`, `PACIENTE`, `AUTONOMO`
- **Regras**: Mesmas regras de isolamento/propriedade; retorna resumo + lista ordenada de tentativas (`attempts`).
- **Response `200 OK`**: `GameSessionDetail`

---

## 4. Endpoints Administrativos (sem telas CRUD nesta entrega)

- `POST /admin/games` (`@Roles('ADMIN')`): cadastra ou atualiza jogo + vínculos com exercícios.
- `PUT /admin/games/:gameId/levels/:levelNumber` (`@Roles('ADMIN')`): cadastra ou atualiza nível validando `config` pelo schema Zod discriminado.
- `POST /admin/plans/:planId/games` (`@Roles('ADMIN', 'PROFISSIONAL')`): libera jogos inteiros em um plano terapêutico (validando `professionalId` quando chamado por `PROFISSIONAL`).
