# Tasks: Sincronização de Jogos Terapêuticos no Aplicativo Mobile

**Input**: Design documents from `/specs/006-mobile-games-sync/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/mobile-games-contracts.md`, `quickstart.md`

**Tests**: Incluídos conforme o Princípio IV (Test-First e Qualidade Automatizada) da Constituição v2.4.0 e o plano de validação em `plan.md`.

**Organization**: Tarefas organizadas por fase e por User Story (`US1` a `US4`) para permitir entrega incremental e validação independente.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode ser executada em paralelo (arquivos distintos, sem dependência de tarefa incompleta)
- **[Story]**: User Story atendida (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Todos os caminhos são relativos à raiz do monorepo (`apps/mobile/...`, `docs/...`)

---

## Phase 1: Setup (Dependências, Assets e Sincronia OpenAPI)

**Purpose**: Preparar dependências de áudio, assets clínicos de feedback e confirmar sincronia dos contratos OpenAPI → Dart sem DTOs manuais.

- [X] T001 Confirmar sincronia dos contratos OpenAPI → Dart executando `pnpm openapi:generate` na raiz e `dart run swagger_parser` + `dart run build_runner build --delete-conflicting-outputs` em `apps/mobile/`, validando os arquivos gerados em `apps/mobile/lib/core/api/generated/games/`
- [X] T002 Adicionar dependência `audioplayers: ^6.1.0` e declarar `assets/sounds/` em `apps/mobile/pubspec.yaml`, executando `flutter pub get` em `apps/mobile/`
- [X] T003 [P] Copiar os arquivos de efeitos sonoros (`success.wav`, `error.wav`, `level-complete.wav`) de `apps/web/public/sounds/` para `apps/mobile/assets/sounds/`

---

## Phase 2: Foundational (Infraestrutura Compartilhada de Jogos)

**Purpose**: Camada base obrigatória (repository, providers Riverpod, resolução de mídia, abstração de áudio, mapeamento de erros e roteamento autenticado) necessária antes de qualquer User Story.

**⚠️ CRITICAL**: Nenhuma User Story deve iniciar antes da conclusão desta fase.

- [X] T004 Expor `gamesClientProvider` consumindo `ref.watch(apiProvider).games` em `apps/mobile/lib/core/api/api_providers.dart`
- [X] T005 [P] Implementar `resolveGameMediaUrl(String relativePath, {String? baseUrl})` com suporte a `--dart-define=MEDIA_BASE_URL` (fallback para `kApiBaseUrl`) e rejeição de path traversal (`..`, caminho vazio ou esquema inválido) em `apps/mobile/lib/core/config/media_url.dart`
- [X] T006 [P] Criar testes unitários para resolução e sanitização de URLs de mídia em `apps/mobile/test/core/config/media_url_test.dart`
- [X] T007 [P] Implementar `GameErrorMapper` para traduzir `DioException` (`401`, `403` acesso revogado/nível bloqueado, `404` jogo indisponível, timeout/rede) em mensagens amigáveis e sinalização `isAccessRevoked` em `apps/mobile/lib/features/games/domain/game_error_mapper.dart`
- [X] T008 [P] Implementar abstração testável `GameAudioPlayer` (reprodução de URL remota, pausa imediata em background e dispose seguro) e `FeedbackSoundsService` (SFX `success`/`error`/`level-complete` com toggle `isSfxMuted` independente do estímulo) em `apps/mobile/lib/core/audio/game_audio_player.dart` e `apps/mobile/lib/core/audio/feedback_sounds_service.dart`
- [X] T009 Implementar `GamesRepository` encapsulando exclusivamente o `GamesClient` gerado (`listGamesCatalog`, `getGameBySlug`, `startGameSession`, `recordGameAttempt`, `finishGameSession`, `listGameSessionHistory`) e `gamesRepositoryProvider` em `apps/mobile/lib/features/games/data/games_repository.dart`
- [X] T010 Implementar providers Riverpod base (`gamesCatalogProvider`, `gameDetailProvider(slug)`, `gameHistoryProvider`) em `apps/mobile/lib/features/games/application/games_providers.dart`
- [X] T011 Expandir `appRouterProvider` em `apps/mobile/lib/app/app_router.dart` para liberar rotas autenticadas `/games/:slug` e `/games/:slug/play` exclusivamente sob `AuthAuthenticated`, mantendo o bloqueio de roles (`PROFISSIONAL`/`ADMIN`) e redirecionamento para `/shell` quando fora das rotas permitidas

**Checkpoint**: Infraestrutura de dados, áudio, mídia e roteamento pronta — User Stories podem avançar.

---

## Phase 3: User Story 1 - Catálogo Real de Jogos Liberados no Mobile (Priority: P1) 🎯 MVP

**Goal**: Substituir o placeholder estático da aba **Jogos** pelo catálogo real retornado por `GET /games`, garantindo que `PACIENTE` veja exclusivamente jogos liberados em seu plano ativo, `AUTONOMO` veja todos os jogos ativos e nenhum jogo fictício seja exibido.

**Independent Test**: Renderizar `GamesTab` com mocks de `gamesCatalogProvider` cobrindo paciente com 1 jogo liberado, paciente sem jogos liberados, conta autônoma com múltiplos jogos, loading e erro com retry, verificando ausência total de jogos fictícios e navegação para `/games/:slug`.

### Tests for User Story 1 ⚠️

- [X] T012 [P] [US1] Escrever testes de widget de `GamesTab` (loading skeleton, empty state paciente vs. autônomo, erro com retry, lista real sem jogos fictícios e navegação ao tocar no card) em `apps/mobile/test/features/shell/games_tab_widget_test.dart`

### Implementation for User Story 1

- [X] T013 [P] [US1] Criar componente reutilizável `FonoGameCard` espelhando o Design System oficial (gradientes semânticos por `GameCatalogResponseDtoItemsItemTheme` via `context.fonoTheme`, zero cores hexadecimais hardcoded, capa com fallback de ícone, badge de níveis, `Semantics` e alvo >= `48x48dp`) em `apps/mobile/lib/core/widgets/fono_game_card.dart`
- [X] T014 [US1] Substituir o placeholder estático de `GamesTab` em `apps/mobile/lib/features/shell/presentation/tabs/games_tab.dart` para consumir `gamesCatalogProvider` com `RefreshIndicator` (pull-to-refresh), estados explícitos de loading (skeleton), empty (mensagem diferenciada para `PACIENTE` vs. `AUTONOMO`), error (botão "Tentar novamente") e lista de `FonoGameCard` navegando para `/games/${game.slug}`

**Checkpoint**: US1 funcional e testável de forma independente (MVP de catálogo seguro no mobile).

---

## Phase 4: User Story 2 - Execução do Jogo "Associação Som-Imagem" com Paridade Pedagógica (Priority: P1)

**Goal**: Permitir selecionar níveis (com desbloqueio sequencial para `PACIENTE` e acesso livre para `AUTONOMO`) e jogar "Associação Som-Imagem" com paridade integral às regras pedagógicas da web (embaralhamento, reprodução automática e repetição ilimitada do estímulo sonoro, alternativa visual/textual acessível, regra "tentar até acertar" sem punição, feedback acolhedor e tratamento gracioso de jogos ainda não suportados no mobile).

**Independent Test**: Testar isoladamente `sound_image_shuffle_test.dart`, `game_detail_page_test.dart` (desbloqueio sequencial, `403` acesso revogado e fallback "Disponível em breve") e `sound_image_game_widget_test.dart` (erro mantém rodada, acerto avança após transição, bloqueio de toques durante transição, botão repetir áudio e fallback visual quando mídia falha).

### Tests for User Story 2 ⚠️

- [X] T015 [P] [US2] Escrever testes unitários determinísticos de embaralhamento (`shuffleList` com `Random` injetável) em `apps/mobile/test/features/games/domain/sound_image_shuffle_test.dart`
- [X] T016 [P] [US2] Escrever testes de widget da engine `SoundImageGameWidget` validando reprodução automática, botão "Repetir som", regra "tentar até acertar" (erro não avança rodada), acerto avança até `onComplete`, trava de cliques durante transição, `Semantics` e fallback quando imagem/áudio falham em `apps/mobile/test/features/games/engines/sound_image_game_widget_test.dart`
- [X] T017 [P] [US2] Escrever testes de widget de `GameDetailPage` validando níveis desbloqueados/bloqueados (`isUnlocked`, `isCompleted`), mensagem `403` com recarga de catálogo e estado "Disponível em breve no aplicativo" para mecânicas/formatos não suportados em `apps/mobile/test/features/games/presentation/game_detail_page_test.dart`

### Implementation for User Story 2

- [X] T018 [P] [US2] Implementar utilitário puro de embaralhamento (`shuffleList<T>(List<T> items, {Random? random})`) em `apps/mobile/lib/features/games/engines/sound_image/sound_image_shuffle.dart`
- [X] T019 [P] [US2] Implementar `GameEngineDescriptor` e `GameEngineRegistry` (despachando por `GameDetailResponseDtoLevelsItemConfigObject` / `ASSOCIACAO` e retornando `null` para `externalIframe` ou mecânicas futuras) em `apps/mobile/lib/features/games/engines/game_engine_registry.dart`
- [X] T020 [US2] Implementar `SoundImageGameWidget` em `apps/mobile/lib/features/games/engines/sound_image/sound_image_game_widget.dart` com embaralhamento de rodadas e opções, reprodução automática do `audioPath` ao iniciar rodada, botão "Repetir som", aviso discreto + rótulo textual acessível em falha de áudio/imagem, grid responsivo (2 a 4 opções) com alvos >= `48x48dp`, regra "tentar até acertar", feedback visual/SFX acolhedor, `MediaQuery.disableAnimations` e pausa de áudio via `WidgetsBindingObserver` quando app for para background
- [X] T021 [P] [US2] Implementar componente `LevelSelectorList` exibindo número, título, `difficultyLabel`, badge de concluído (`isCompleted`), cadeado com explicação para níveis bloqueados (`!isUnlocked`) e acessibilidade (`Semantics`) em `apps/mobile/lib/features/games/presentation/widgets/level_selector_list.dart`
- [X] T022 [US2] Implementar `GameDetailPage` em `apps/mobile/lib/features/games/presentation/pages/game_detail_page.dart` consumindo `gameDetailProvider(slug)`, exibindo cabeçalho do jogo, `LevelSelectorList`, estados de loading/erro/`403` (invalidando `gamesCatalogProvider`) e estado informativo "Disponível em breve no aplicativo" quando `GameEngineRegistry` não suportar o jogo

**Checkpoint**: US1 + US2 completas — paciente navega do catálogo até os níveis e joga *Associação Som-Imagem* com paridade pedagógica total.

---

## Phase 5: User Story 3 - Telemetria Clínica, Controle de Sessão e Saída Segura (Priority: P2)

**Goal**: Garantir o ciclo completo de telemetria (`POST /games/sessions`, `POST /games/sessions/{sessionId}/attempts` com `sequenceOrder` monotônico e `reactionTimeMs >= 0`, `PATCH /games/sessions/{sessionId}/finish` com `completed` ou `abandoned` após flush de tentativas pendentes), diálogo de confirmação ao sair ou pressionar o botão voltar (`PopScope`), tela de resumo final e invalidação automática de níveis e histórico.

**Independent Test**: Testar `game_session_controller_test.dart` (fluxo start → attempts → flush → finish completed/abandoned, retry em erro de rede no finish e invalidação de `gameDetailProvider`/`gameHistoryProvider`) e `game_play_page_test.dart` (`PopScope` abrindo diálogo de confirmação, cancelamento mantendo partida, confirmação encerrando como `abandoned`, toggle de mute SFX e `GameSummaryCard`).

### Tests for User Story 3 ⚠️

- [X] T023 [P] [US3] Escrever testes unitários de `GameSessionController` validando abertura de sessão, envio ordenado de tentativas, espera de flush antes do `finish`, retry em falha de rede no `finish`, tratamento de `403` e invalidação de `gameDetailProvider` + `gameHistoryProvider` em `apps/mobile/test/features/games/application/game_session_controller_test.dart`
- [X] T024 [P] [US3] Escrever testes de widget de `GamePlayPage` validando `PopScope` / botão "Sair do jogo" com `ExitGameDialog` (`abandoned`), toggle de silenciar efeitos sonoros (sem silenciar estímulo) e renderização do `GameSummaryCard` ao concluir em `apps/mobile/test/features/games/presentation/game_play_page_test.dart`

### Implementation for User Story 3

- [X] T025 [P] [US3] Criar modelos imutáveis `GameSessionPhase` e `GameSessionUiState` (`phase`, `activeSessionId`, `selectedLevel`, `summary`, `pendingFinishStatus`, `pendingAttemptsCount`, `errorMessage`, `isAccessRevoked`) em `apps/mobile/lib/features/games/domain/game_session_state.dart`
- [X] T026 [US3] Implementar `GameSessionController` (`Notifier`/`AutoDisposeNotifier`) em `apps/mobile/lib/features/games/application/game_session_controller.dart` gerenciando `startSession`, `recordAttempt` (com rastreamento de futures pendentes), `finishSession(status)` com flush garantido e retry em erro de rede, além da invalidação automática de `gameDetailProvider(slug)` e `gameHistoryProvider` ao finalizar
- [X] T027 [P] [US3] Implementar `ExitGameDialog` (alerta claro informando que o progresso parcial será salvo como sessão interrompida, com ações "Continuar jogando" e "Sair e salvar") em `apps/mobile/lib/features/games/presentation/widgets/exit_game_dialog.dart`
- [X] T028 [P] [US3] Implementar `GameSummaryCard` exibindo `accuracyPercent`, `correctAttempts`, `totalAttempts`, `durationSeconds` formatado e ações ("Jogar novamente", "Próximo nível" quando houver próximo nível desbloqueado e "Voltar aos jogos") em `apps/mobile/lib/features/games/presentation/widgets/game_summary_card.dart`
- [X] T029 [US3] Implementar `GamePlayPage` em `apps/mobile/lib/features/games/presentation/pages/game_play_page.dart` integrando `PopScope`, barra superior com controle de SFX (`isSfxMuted`), `GameSessionController`, `GameEngineRegistry`, `ExitGameDialog`, `GameSummaryCard` e retry visual em falha de envio de encerramento

**Checkpoint**: US1 + US2 + US3 completas — partidas no mobile gravam telemetria clínica completa (`CASA_REMOTO` / `AUTONOMO`), desbloqueiam próximo nível e protegem contra saída acidental.

---

## Phase 6: User Story 4 - Aba de Progresso com Histórico Real de Sessões (Priority: P3)

**Goal**: Substituir o placeholder estático da aba **Progresso** (`ProgressTab`) pelo histórico real retornado por `GET /games/sessions/history`, exibindo cards de resumo de evolução e lista cronológica de sessões com atualização automática após novas partidas.

**Independent Test**: Renderizar `ProgressTab` com mocks de `gameHistoryProvider` nos cenários de carregamento, lista vazia, erro com retry e lista populada (sessões `completed` e `abandoned`), verificando cálculo de média de acertos, duração e ordenação.

### Tests for User Story 4 ⚠️

- [X] T030 [P] [US4] Escrever testes de widget de `ProgressTab` cobrindo loading, estado vazio acolhedor, erro com retry, resumo de métricas (`ProgressSummaryMetrics`) e renderização de sessões concluídas/interrompidas em `apps/mobile/test/features/shell/progress_tab_widget_test.dart`

### Implementation for User Story 4

- [X] T031 [P] [US4] Implementar calculadora pura `ProgressSummaryMetrics.fromItems(List<GameSessionHistoryResponseDtoItemsItem>)` (`totalSessions`, `completedSessions`, `averageAccuracyPercent`, `totalPracticeSeconds`) em `apps/mobile/lib/features/games/domain/progress_summary_metrics.dart`
- [X] T032 [US4] Substituir o placeholder estático de `ProgressTab` em `apps/mobile/lib/features/shell/presentation/tabs/progress_tab.dart` para consumir `gameHistoryProvider` com `RefreshIndicator`, cards de resumo de evolução, lista cronológica de práticas (nome do jogo, nível, badge Concluída/Interrompida, taxa de acerto %, duração e data/hora) e estados explícitos de loading/empty/error

**Checkpoint**: Todas as 4 User Stories (US1, US2, US3, US4) completas e integradas no shell do paciente.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Validação de guardrails constitucionais, análise estática, suíte completa de testes e baixa oficial na fila de sincronia Web ↔ Mobile.

- [X] T033 Auditar todos os arquivos criados/alterados em `apps/mobile/lib/` garantindo zero `Color(0xFF...)` fora de `lib/core/theme/app_theme.dart`, zero DTOs manuais fora de `lib/core/api/generated/`, zero menções a anúncios e conformidade de `Semantics` / `48x48dp`
- [X] T034 Atualizar o item **sound-image** para concluído (`[x]`) com data e resumo dos arquivos Dart implementados em `docs/mobile-sync/pending-games.md`
- [X] T035 Executar validação completa (`flutter analyze` e `flutter test` em `apps/mobile/`) e conferir os cenários descritos em `specs/006-mobile-games-sync/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Sem dependências — iniciar imediatamente (`T001` → `T002`, com `T003` em paralelo).
- **Phase 2 (Foundational)**: Depende da Phase 1 — **BLOQUEIA** todas as User Stories.
- **Phase 3 (US1 — Catálogo Real, P1)**: Depende da Phase 2. Independente das demais stories.
- **Phase 4 (US2 — Associação Som-Imagem & Níveis, P1)**: Depende da Phase 2 (e integra navegação a partir de US1).
- **Phase 5 (US3 — Telemetria & Saída Segura, P2)**: Depende da Phase 2 e integra com `GameEngineRegistry` / `SoundImageGameWidget` (Phase 4) em `GamePlayPage`.
- **Phase 6 (US4 — Aba Progresso, P3)**: Depende apenas da Phase 2 (consome `gameHistoryProvider`), podendo ser desenvolvida em paralelo com US2/US3.
- **Phase 7 (Polish)**: Depende da conclusão de todas as fases anteriores.

### Parallel Opportunities

- **Phase 1**: `T003` pode rodar em paralelo com `T001`/`T002`.
- **Phase 2**: `T005`, `T006`, `T007`, `T008` podem rodar em paralelo após `T004`.
- **Phase 3 (US1)**: `T012` e `T013` em paralelo antes de `T014`.
- **Phase 4 (US2)**: `T015`, `T016`, `T017`, `T018`, `T019`, `T021` em paralelo (arquivos distintos).
- **Phase 5 (US3)**: `T023`, `T024`, `T025`, `T027`, `T028` em paralelo antes de `T026` e `T029`.
- **Phase 6 (US4)**: `T030` e `T031` em paralelo antes de `T032`.

---

## Implementation Strategy

### MVP First (US1 + US2)
1. Completar **Phase 1 (Setup)** e **Phase 2 (Foundational)**.
2. Entregar **Phase 3 (US1)** → paciente já visualiza catálogo real isolado pelo plano terapêutico (zero jogos fictícios).
3. Entregar **Phase 4 (US2)** + **Phase 5 (US3)** → paciente joga *Associação Som-Imagem* no celular com telemetria clínica completa (`CASA_REMOTO`).
4. Entregar **Phase 6 (US4)** → paciente acompanha evolução real na aba Progresso.
5. Finalizar **Phase 7 (Polish)** → `flutter analyze`, `flutter test` e baixa em `docs/mobile-sync/pending-games.md`.
