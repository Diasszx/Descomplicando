# Contrato: Catálogo de Tools MCP (`POST /mcp`)

**Endpoint**: `POST /mcp` (Streamable HTTP stateless, JSON-RPC 2.0 via `@modelcontextprotocol/sdk`).
**Autenticação**: `Authorization: Bearer <fgat_...>` validado pelo `McpBearerGuard`.
**Schemas Zod**: `packages/shared/src/mcp/`.

## Regras transversais

1. **Visibilidade por perfil**: `tools/list` retorna apenas as tools permitidas para o `role` da conexão autenticada.
2. **Escopos**:
   - Tools marcadas com `READ` exigem `fono:read` (sempre presente).
   - Tools marcadas com `WRITE` exigem `fono:write`. Se a conexão não tiver `fono:write`, a tool retorna `{ isError: true, content: [...] }` com código `WRITE_SCOPE_REQUIRED` orientando a reconexão no FonoGames (FR-025).
3. **Minimização (FR-026 / SC-005)**: nenhuma resposta contém `email`, `cpf`, `phone`, `address`, `password`, `token`, `inviteUrl` ou `firebaseUid`.
4. **Isolamento clínico (IDOR)**: toda tool de `PROFISSIONAL` filtra estritamente pelo `professionalId` derivado do token; acesso a `patientId` de outra carteira retorna erro `PATIENT_NOT_FOUND` (sem revelar existência).
5. **Bilíngue (FR-029)**: cada tool expõe `description` em PT-BR + EN e descrições claras nos campos Zod.
6. **Funções proibidas (FR-027)**: nunca expor arquivar/excluir paciente, gerar/resetar credenciais, confirmar/reenviar convites, gerir MFA/biometria, ações `ADMIN` ou exportação integral de prontuário.

## Códigos de erro de tool (`isError: true`)

| Código | Quando ocorre |
|---|---|
| `WRITE_SCOPE_REQUIRED` | Chamada de tool `WRITE` sem escopo `fono:write` |
| `ROLE_NOT_ALLOWED` | Tentativa de invocar tool fora do perfil da conexão |
| `PATIENT_NOT_FOUND` | Paciente inexistente ou fora da carteira do profissional |
| `GAME_NOT_FOUND` | Jogo inexistente, inativo ou não liberado (para `PACIENTE`) |
| `EMAIL_ALREADY_REGISTERED` | `cadastrar_paciente` com e-mail já em uso (sem revelar dono) |
| `PATIENT_CREATE_RATE_LIMIT` | Excedido limite de 10 cadastros/hora na conexão (FR-057) |
| `VALIDATION_ERROR` | Parâmetros inválidos segundo schema Zod |

---

## Grupo 1 — Comuns (todos os perfis conectados: `PROFISSIONAL`, `PACIENTE`, `AUTONOMO`)

| # | Tool | Escopo | Input principal | Output principal |
|---|---|---|---|---|
| 1 | `meu_perfil` | `READ` | `{}` | `{ displayName, role, grantedScopes, connectionExpiresAt }` |
| 2 | `listar_jogos` | `READ` | `{ areaId?, skillId?, mechanicType?, page?, pageSize? }` | `{ items: [{ id, slug, name, categoryLabel, mechanicType, levelsCount, areas, skills }], total }` *(para `PACIENTE`, apenas jogos liberados com `removedAt IS NULL`)* |
| 3 | `detalhar_jogo` | `READ` | `{ slugOrId }` | `{ id, slug, name, description, categoryLabel, mechanicType, areas, skills, objectives, levels: [{ number, title, difficulty }] }` |
| 4 | `listar_areas_terapeuticas` | `READ` | `{}` | `{ areas: [{ id, name, skills: [{ id, name, objectives: [{ id, description }] }] }] }` |

---

## Grupo 2 — `PROFISSIONAL` (Leitura)

| # | Tool | Escopo | Input principal | Output principal |
|---|---|---|---|---|
| 5 | `buscar_pacientes` | `READ` | `{ query?, activationStatus?, page?, pageSize? }` | `{ items: [{ id, name, ageYears, ageGroup, activationStatus, activePlanStatus, weeklyGoalEnabled }], total }` |
| 6 | `ficha_paciente` | `READ` | `{ patientId }` | `{ id, name, ageYears, ageGroup, startedAt, activationStatus, activePlanStatus, releasedGamesCount, lastSessionAt }` *(sem e-mail, CPF ou telefone)* |
| 7 | `plano_terapeutico_paciente` | `READ` | `{ patientId }` | `{ planId, status, startDate, objectives: string[], releasedGames: [{ gameId, slug, name, releasedLevelNumber, releasedAt }] }` *(somente `removedAt IS NULL`)* |
| 8 | `historico_sessoes_paciente` | `READ` | `{ patientId, fromDate?, toDate?, gameId?, origin?, page?, pageSize? }` | `{ items: [{ sessionId, gameName, levelNumber, origin, status, startedAt, durationSeconds, correctCount, errorCount, accuracyPercentage }], total }` *(janela máx. 366 dias)* |
| 9 | `metricas_desempenho_paciente` | `READ` | `{ patientId, fromDate?, toDate?, gameId? }` | `{ totalSessions, completedSessions, avgAccuracyPercentage, avgReactionTimeMs, byGame: [{ gameId, gameName, sessions, avgAccuracyPercentage, avgReactionTimeMs, trend }] }` |
| 10 | `adesao_meta_semanal` | `READ` | `{ patientId?, weeks? }` *(1–12, default 4)* | `{ items: [{ patientId, patientName, targetPerWeek, isEnabled, weeks: [{ weekKey, completedDays, targetDays, achieved }] }] }` |

---

## Grupo 3 — `PROFISSIONAL` (Relatórios)

| # | Tool | Escopo | Input principal | Output principal |
|---|---|---|---|---|
| 11 | `resumo_evolucao_paciente` | `READ` | `{ patientId, fromDate, toDate }` *(máx. 366 d)* | `{ patientId, patientName, period, sessionsCount, accuracyStartPct, accuracyEndPct, accuracyDeltaPct, avgReactionTimeMs, weeklyGoalAdherencePct, highlights: string[], attentionPoints: string[] }` |
| 12 | `comparativo_carteira` | `READ` | `{ fromDate, toDate, sortBy?: 'adherence' \| 'accuracy' \| 'sessions' }` | `{ period, totalPatients, avgAdherencePct, avgAccuracyPct, patients: [{ patientId, patientName, sessionsCount, avgAccuracyPct, adherencePct }] }` |

---

## Grupo 4 — `PROFISSIONAL` (Escrita — exige `fono:write`)

| # | Tool | Escopo | Input principal | Output principal |
|---|---|---|---|---|
| 13 | `cadastrar_paciente` | `WRITE` | `{ name, birthDate, ageGroup, responsibleEmail, gameIds?, weeklyGoal? }` | `{ patientId, name, activationStatus: 'PENDING_CONFIRMATION', nextActionMessage }` *(NÃO envia e-mail; NÃO retorna e-mail/senha/link; limite 10/h)* |
| 14 | `atualizar_paciente` | `WRITE` | `{ patientId, name?, birthDate?, ageGroup? }` | `{ patientId, name, ageYears, ageGroup }` *(e-mail só pode ser alterado/conferido no painel/app antes da confirmação)* |
| 15 | `salvar_plano_terapeutico` | `WRITE` | `{ patientId, startDate?, status: 'ACTIVE' \| 'PAUSED' \| 'COMPLETED' }` | `{ planId, patientId, status, startDate }` |
| 16 | `prescrever_jogo` | `WRITE` | `{ patientId, gameId, releasedLevelNumber? }` | `{ planId, gameId, gameName, releasedLevelNumber, status: 'RELEASED' }` *(faz upsert limpando `removedAt`)* |
| 17 | `remover_jogo_do_plano` | `WRITE` | `{ patientId, gameId }` | `{ planId, gameId, removedAt, historyPreserved: true }` *(soft delete via `removedAt`)* |
| 18 | `configurar_meta_semanal` | `WRITE` | `{ patientId, daysOfWeek, reminderTime?, timezone?, isEnabled }` | `{ patientId, daysOfWeek, targetPerWeek, reminderTime, isEnabled }` |

---

## Grupo 5 — `PACIENTE` e `AUTONOMO`

| # | Tool | Escopo | Input principal | Output principal |
|---|---|---|---|---|
| 19 | `meu_historico` | `READ` | `{ fromDate?, toDate?, gameId?, page?, pageSize? }` | `{ items: [{ sessionId, gameName, levelNumber, status, startedAt, durationSeconds, correctCount, errorCount, accuracyPercentage }], total }` |
| 20 | `meu_progresso` | `READ` | `{ fromDate?, toDate? }` | `{ totalSessions, completedSessions, avgAccuracyPercentage, weeklyGoal: { isEnabled, targetDays, completedDays, remainingDays, daysOfWeek, reminderTime } }` |
| 21 | `ajustar_lembretes` | `WRITE` | `{ notificationsEnabled, reminderTime?, daysOfWeek? }` *(`PACIENTE` só altera `notificationsEnabled`; `AUTONOMO` pode ajustar também `daysOfWeek`/`reminderTime`)* | `{ notificationsEnabled, reminderTime, daysOfWeek }` |

> **Contagem**: 4 (comuns) + 6 (profissional leitura) + 2 (profissional relatórios) + 6 (profissional escrita) + 3 (paciente/autônomo) = **21 tools** operacionais (FR-030..033, FR-040..047, FR-050..055, FR-060..062). A 22ª capacidade da spec (FR-056/057) são regras transversais de validação e rate limit aplicadas às tools de escrita.
