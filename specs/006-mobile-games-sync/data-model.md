# Data Model: Sincronização de Jogos Terapêuticos no Aplicativo Mobile

**Feature**: `006-mobile-games-sync` | **Date**: 2026-12-22

> **Regra de Ouro (Constituição v2.4.0)**: Todos os DTOs de transporte de rede são consumidos diretamente de `apps/mobile/lib/core/api/generated/games/models/` (gerados via `swagger_parser` a partir de `apps/api/openapi.json`). Nenhuma classe DTO de API é criada manualmente em Dart. Este documento define apenas os modelos de estado de UI/aplicação (domain/application state) e o mapeamento de transições no cliente Flutter.

---

## 1. DTOs Oficiais Consumidos (Gerados — Somente Leitura)

| Entidade | Classe Dart Gerada | Origem OpenAPI | Uso no Mobile |
| :--- | :--- | :--- | :--- |
| Catálogo de Jogos | `GameCatalogResponseDto` / `GameCatalogResponseDtoItemsItem` | `GET /games` | Lista de cards na `GamesTab` (filtrada no servidor por plano ativo para `PACIENTE`) |
| Detalhe e Níveis | `GameDetailResponseDto` / `GameDetailResponseDtoLevelsItem` | `GET /games/{slug}` | Seleção de níveis (`isUnlocked`, `isCompleted`, `difficultyLabel`) e config das rodadas |
| Config de Rodada (`ASSOCIACAO`) | `GameDetailResponseDtoLevelsItemConfigObject` / `...RoundsItem` / `...OptionsItem` | `GET /games/{slug}` | Estímulo (`stimulusId`, `stimulusLabel`, `audioPath`), `correctOptionId` e opções visuais |
| Início de Sessão | `StartGameSessionRequestDto` / `StartGameSessionResponseDto` | `POST /games/sessions` | Abertura de partida vinculada ao `gameId` e `levelId` (origem definida pelo servidor) |
| Tentativa | `RecordGameAttemptRequestDto` / `GameAttemptResponseDto` | `POST /games/sessions/{sessionId}/attempts` | Envio de cada clique em opção com `sequenceOrder`, `roundNumber`, `isCorrect` e `reactionTimeMs` |
| Encerramento / Resumo | `FinishGameSessionRequestDto` / `GameSessionSummaryDto` | `PATCH /games/sessions/{sessionId}/finish` | Encerramento como `completed` ou `abandoned` e exibição de resumo final |
| Histórico | `GameSessionHistoryResponseDto` / `GameSessionHistoryResponseDtoItemsItem` | `GET /games/sessions/history` | Lista cronológica e agregação de métricas na `ProgressTab` |

---

## 2. Estados de Aplicação (Riverpod — Não-DTO)

### 2.1 `GameSessionPhase` (Máquina de Estados do Runner)

```text
idle ──(startLevel)──▶ starting ──(API ok)──▶ playing
  ▲                       │                      │
  │                       ▼ (API error)          ├──(last round correct)──▶ finishing(completed) ──▶ completed(summary)
  │                    failed                    │                                │ (API error)
  │                                              │                                ▼
  └──────────────(reset / back)──────────────────┴──(confirm exit)────────▶ finishing(abandoned) ──▶ exit
```

Campos de `GameSessionUiState` (imutável):
- `phase`: `idle | starting | playing | finishing | completed | error`
- `activeSessionId`: `String?`
- `selectedLevel`: `GameDetailResponseDtoLevelsItem?`
- `summary`: `GameSessionSummaryDto?`
- `pendingFinishStatus`: `FinishGameSessionRequestDtoStatus?` (permite retry seguro em caso de falha de rede ao encerrar)
- `pendingAttemptsCount`: `int` (rastreia envios em andamento para aguardar flush antes do `finish`)
- `errorMessage`: `String?`
- `isAccessRevoked`: `bool` (sinaliza resposta `403` para recarregar catálogo e orientar o paciente)

### 2.2 `SoundImageRoundState` (Estado Interno da Engine `sound-image`)

- `preparedRounds`: lista de `GameDetailResponseDtoLevelsItemConfigObjectRoundsItem` com rodadas e opções embaralhadas no início da partida (aceitando `Random?` injetável para testes determinísticos).
- `roundIndex`: `int` (`0 .. preparedRounds.length - 1`).
- `sequenceOrder`: `int` (contador monotônico iniciado em `0`, incrementado a cada tentativa de qualquer rodada).
- `roundStartedAt`: `DateTime` / `Stopwatch` (reiniciado a cada nova rodada para calcular `reactionTimeMs >= 0`).
- `lastFeedbackOptionId`: `String?` e `lastFeedbackIsCorrect`: `bool?`.
- `isTransitioning`: `bool` (trava novos toques durante o delay de transição após acerto — padrão `850ms`, reduzido quando `disableAnimations` estiver ativo).
- `audioState`: `idle | loading | playing | error`.
- `isSfxMuted`: `bool` (silencia apenas efeitos de feedback, nunca o estímulo fonoaudiológico).

### 2.3 `ProgressSummaryMetrics` (Agregação de Leitura para `ProgressTab`)

Calculado no cliente a partir de `GameSessionHistoryResponseDto.items`:
- `totalSessions`: `int`
- `completedSessions`: `int`
- `averageAccuracyPercent`: `double` (média de `accuracyPercent` entre sessões concluídas; `0` quando vazio)
- `totalPracticeSeconds`: `int` (soma de `durationSeconds`)

---

## 3. Regras de Validação e Paridade

1. **Paridade de tentativa**: Cada toque em uma opção gera exatamente 1 `RecordGameAttemptRequestDto` com `sequenceOrder` sequencial (`1, 2, 3...`), `roundNumber` (`1`-based) e `reactionTimeMs >= 0`.
2. **Regra "tentar até acertar"**: Quando `isCorrect == false`, a engine mantém `roundIndex` inalterado, habilita novo toque imediato e mantém o botão "Repetir som" ativo.
3. **Desbloqueio sequencial**: Controlado pelo backend via `level.isUnlocked` e `level.isCompleted`. O app nunca desbloqueia manualmente um nível cujo `isUnlocked == false`.
4. **Integridade de encerramento**: Antes de chamar `finishGameSession`, o controlador aguarda a conclusão das promessas de `recordGameAttempt` pendentes para garantir que o servidor calcule `totalAttempts`, `correctAttempts`, `wrongAttempts` e `accuracyPercent` sobre 100% das tentativas realizadas.
