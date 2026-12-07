---

description: "Actionable, dependency-ordered task list for Motor de Jogos e Jogo Piloto (Associação Som-Imagem)"
---

# Tasks: Motor de Jogos e Jogo Piloto (Associação Som-Imagem)

**Input**: Design documents from `/specs/003-pilot-game-engine/`  
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Incluídos conforme Princípio IV da Constitution (Test-First e CI/CD: testes unitários Zod, testes de services, testes de integração Supertest validando `403 Forbidden` e testes de componentes React/acessibilidade).

**Organization**: Tarefas agrupadas por User Story em ordem de prioridade (`P1 → P2 → P3`), permitindo implementação e validação independentes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos distintos, sem dependência de tarefa incompleta)
- **[Story]**: User Story correspondente (`[US1]` a `[US5]`) — omitido nas fases de Setup, Foundational e Polish

---

## Phase 1: Setup (Shared Infrastructure & Media Config)

**Purpose**: Configurar variável de ambiente desacoplada para o Supabase Storage e utilitário de resolução de mídia no frontend web.

- [X] T001 Adicionar `VITE_MEDIA_BASE_URL` (URL válida, exigindo `https://` quando `PROD=true`, com fallback seguro em dev/test) no `WebEnvSchema` em `apps/web/src/lib/env.ts` e atualizar testes em `apps/web/src/lib/env.test.ts`
- [X] T002 [P] Documentar `VITE_MEDIA_BASE_URL` (exemplo Supabase Storage public bucket) em `apps/web/.env.example`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Contratos compartilhados Zod em `@fono/shared`, modelagem relacional Prisma + migration + seed do jogo piloto, e registro de módulos base na API.

**⚠️ CRITICAL**: Nenhuma User Story deve iniciar antes desta fase estar concluída.

- [X] T003 [P] Criar enums Zod (`GameMechanicTypeSchema`, `GameRuntimeTypeSchema`, `GameCategoryThemeSchema`, `GameSessionOriginSchema`, `GameSessionStatusSchema`, `TherapeuticPlanStatusSchema`) em `packages/shared/src/games/games.enums.ts`
- [X] T004 [P] Criar `RelativeMediaPathSchema` (`string().trim().min(1).max(300)` rejeitando `..`, barra inicial `/` e protocolos `http://`, `https://`, `data:`, `javascript:`) em `packages/shared/src/games/media-path.schema.ts`
- [X] T005 Criar `SoundImageLevelConfigSchema` (`mechanicType: 'ASSOCIACAO'`, 1–20 rodadas com `stimulusId` max 64, `stimulusLabel` max 120, `audioPath`, `correctOptionId` validado contra `options`, 2–4 opções com `optionId` único, `label`, `imagePath`, `imageAlt` max 160) e união discriminada `GameLevelConfigSchema` em `packages/shared/src/games/level-config.schema.ts`
- [X] T006 Criar DTOs Zod de catálogo, detalhe de jogo/níveis, início de sessão, registro de tentativa (`sequenceOrder >= 1`, `roundNumber >= 1`, `reactionTimeMs` entre `0` e `300000`), encerramento (`COMPLETED | ABANDONED`), resumo/histórico e item de paciente do Context Switcher em `packages/shared/src/games/games.schema.ts`
- [X] T007 [P] Criar DTOs Zod administrativos (`UpsertAdminGameRequestSchema`, `UpsertAdminGameLevelRequestSchema`, `AssignPatientPlanGamesRequestSchema`) em `packages/shared/src/games/admin-games.schema.ts`
- [X] T008 Exportar o módulo `games` em `packages/shared/src/games/index.ts` e re-exportar em `packages/shared/src/index.ts`
- [X] T009 Criar testes unitários validando todos os schemas Zod (incluindo rejeição de path traversal em `RelativeMediaPathSchema` e `correctOptionId` inválido em `SoundImageLevelConfigSchema`) em `packages/shared/src/games/games.schema.test.ts` e compilar com `pnpm --filter @fono/shared build`
- [X] T010 Adicionar enums e models Prisma (`Professional`, `Patient`, `TherapeuticArea`, `Skill`, `TherapeuticObjective`, `Exercise`, `Game`, `GameExercise`, `GameLevel`, `TherapeuticPlan`, `TherapeuticPlanGame`, `GameSession`, `GameSessionAttempt`) com UUID, `snake_case`, soft delete (`deletedAt`), `Decimal(5,2)` em `accuracyPercentage`, `@@unique([gameId, levelNumber])`, `@@unique([sessionId, sequenceOrder])` e índices de performance em `apps/api/prisma/schema.prisma`
- [X] T011 Gerar e aplicar migration controlada do Prisma (`add_games_and_sessions`) em `apps/api/prisma/migrations/` sem comandos destrutivos
- [X] T012 Criar seed idempotente em `apps/api/prisma/seed.ts` populando Matriz Terapêutica, jogo piloto `associacao-som-imagem` (`runtimeType: INTERNAL`, `mechanicType: ASSOCIACAO`, `theme: EMERALD`) com 3 níveis × 5 rodadas (2 → 3 → 4 opções e caminhos relativos de mídia), além de registros mínimos de vínculo profissional/paciente/plano para testes locais
- [X] T013 [P] Criar helper `resolveGameMediaUrl(relativePath)` validando contra `RelativeMediaPathSchema` e concatenando `webEnv.VITE_MEDIA_BASE_URL` em `apps/web/src/lib/media-url.ts` com testes unitários em `apps/web/src/lib/media-url.test.ts`

**Checkpoint**: Contratos `@fono/shared` compilados, migration aplicada, seed pronto e resolução de mídia testada.

---

## Phase 3: User Story 1 - Executar Jogo Piloto de Associação Som-Imagem com Telemetria por Tentativa (Priority: P1) 🎯 MVP

**Goal**: Permitir que um usuário Autônomo ou Profissional (sem paciente selecionado) visualize o catálogo com `GameCard`, abra o jogo piloto **Associação Som-Imagem**, jogue qualquer um dos 3 níveis (5 rodadas, 2→3→4 opções embaralhadas, tentativa até acertar com repetição de áudio), grave cada tentativa individualmente e visualize o resumo final e o histórico básico.

**Independent Test**: Logar como `AUTONOMO`, acessar `/jogos`, iniciar o Nível 1 do jogo piloto, errar propositalmente a 1ª figura (validando feedback gentil e permanência na rodada), acertar as 5 rodadas e conferir na tela de resumo e em `/jogos/historico` os totais (`5` acertos, `1` erro, `6` tentativas, `83,33%`) e todas as 6 tentativas individuais salvas.

### Tests for User Story 1 ⚠️

> **NOTE**: Escrever os testes primeiro para validar os contratos e regras antes/durante a implementação.

- [X] T014 [P] [US1] Criar testes unitários de `GamesService` e `GameSessionsService` (catálogo, detalhe de níveis, criação de sessão `IN_PROGRESS`, idempotência por `(sessionId, sequenceOrder)` e cálculo de métricas no `finish` incluindo `0` tentativas → `0%`) em `apps/api/src/games/games.service.spec.ts` e `apps/api/src/games/game-sessions.service.spec.ts`
- [X] T015 [P] [US1] Criar testes unitários de `shuffleArray` (Fisher-Yates determinístico com `rng` injetável) e de `SoundImageGame` (embaralhamento, tentativa até acertar, repetição de áudio, bloqueio de duplo clique na transição e navegação por teclado) em `apps/web/src/features/games/engines/sound-image/sound-image-game.test.tsx`

### Implementation for User Story 1

- [X] T016 [US1] Implementar `GamesService` (`listCatalog`, `getGameBySlug` com validação Zod de `config`) em `apps/api/src/games/games.service.ts`
- [X] T017 [US1] Implementar `GameSessionsService` (`startSession`, `recordAttempt` com idempotência por `(sessionId, sequenceOrder)` e `409 Conflict` se já encerrada, `finishSession` recalculando métricas no servidor, `listHistory` e `getSessionDetail`) em `apps/api/src/games/game-sessions.service.ts`
- [X] T018 [US1] Implementar `GamesController` (`GET /games`, `GET /games/:slug`, `POST /games/sessions`, `POST /games/sessions/:sessionId/attempts`, `PATCH /games/sessions/:sessionId/finish`, `GET /games/sessions/history`, `GET /games/sessions/:sessionId`) protegido por `FirebaseAuthGuard`, `SessionReadyGuard`, `RolesGuard` e `ZodValidationPipe` em `apps/api/src/games/games.controller.ts`
- [X] T019 [US1] Criar `GamesModule` em `apps/api/src/games/games.module.ts` e registrá-lo em `apps/api/src/app.module.ts`
- [X] T020 [P] [US1] Definir tipos de runtime (`GameEngineProps`, `GameAttemptPayload`) em `apps/web/src/features/games/types.ts` e serviço HTTP Axios (`gamesApiService`) em `apps/web/src/features/games/services/games-api.service.ts`
- [X] T021 [P] [US1] Criar custom hooks TanStack Query (`useGamesCatalog`, `useGameDetail`, `useGameSession`, `useGameHistory`) em `apps/web/src/features/games/hooks/use-games-catalog.ts`, `use-game-detail.ts`, `use-game-session.ts` e `use-game-history.ts`
- [X] T022 [P] [US1] Criar hook `useGameAudio` (baseado em `HTMLAudioElement` com estados `idle | loading | playing | error`, cancelamento limpo ao desmontar/trocar rodada e botão de retry em falha de rede) em `apps/web/src/features/games/hooks/use-game-audio.ts`
- [X] T023 [P] [US1] Implementar `shuffleArray` em `apps/web/src/features/games/engines/sound-image/utils.ts` e o motor piloto `SoundImageGame` (3 níveis × 5 rodadas, 2→3→4 opções, tentativa até acertar com feedback gentil, botão acessível "Ouvir som", fallback de imagem/áudio e bloqueio de duplo clique) em `apps/web/src/features/games/engines/sound-image/sound-image-game.tsx`
- [X] T024 [US1] Criar registro lazy `GAME_ENGINE_REGISTRY` (mapeando `'associacao-som-imagem'` via `React.lazy`) em `apps/web/src/features/games/components/game-engine-registry.ts`
- [X] T025 [US1] Criar componentes `LevelSelector`, `GameSummaryCard`, `SessionHistoryList` e o orquestrador `GameRunner` (com estados Loading/Empty/Error, `<Suspense>`, disparo de `startSession` / `recordAttempt` / `finishSession` e suporte informativo a `EXTERNAL_IFRAME`) em `apps/web/src/features/games/components/level-selector.tsx`, `game-summary-card.tsx`, `session-history-list.tsx` e `game-runner.tsx`
- [X] T026 [US1] Criar páginas `GamesCatalogPage` (usando `GameCard` com tokens semânticos e estados `Skeleton` / `EmptyState` / erro com retry), `GamePlayPage` e `GameHistoryPage` em `apps/web/src/features/games/pages/games-catalog-page.tsx`, `game-play-page.tsx` e `game-history-page.tsx`, registrando rotas `/jogos`, `/jogos/:slug` e `/jogos/historico` em `apps/web/src/app/App.tsx`

**Checkpoint**: User Story 1 (MVP) totalmente funcional e testável ponta a ponta para `AUTONOMO` e `PROFISSIONAL` em modo teste.

---

## Phase 4: User Story 2 - Atendimento Clínico com Context Switcher e Banner Fixo (Priority: P1)

**Goal**: Permitir que o fonoaudiólogo selecione um paciente da sua carteira ativa no Context Switcher, exiba o banner fixo `Atendendo: [Nome do Paciente]` no catálogo e durante toda a partida, grave sessões no prontuário do paciente com origem `CLINICA_PRESENCIAL` e bloqueie estritamente qualquer acesso/gravação cruzada (`403 Forbidden` anti-IDOR).

**Independent Test**: Logar como `PROFISSIONAL`, selecionar um paciente da própria carteira, confirmar banner fixo em `/jogos` e `/jogos/associacao-som-imagem`, concluir uma partida no Nível 3 e confirmar origem `CLINICA_PRESENCIAL` vinculada ao paciente; via teste Supertest, confirmar `403 Forbidden` ao tentar usar `patientId` de outro profissional.

### Tests for User Story 2 ⚠️

- [X] T027 [P] [US2] Criar teste de integração Supertest validando `GET /patients/context-options`, gravação `CLINICA_PRESENCIAL` para paciente próprio, `TESTE_PROFISSIONAL_AUTONOMO` sem paciente e `403 Forbidden` ao tentar iniciar sessão ou consultar histórico com `patientId` de outro profissional em `apps/api/test/games-clinical-context.e2e-spec.ts`
- [X] T028 [P] [US2] Criar testes de componente para `ActivePatientBanner` (visibilidade no catálogo e na partida, bloqueio de troca durante sessão `IN_PROGRESS` e encerramento do contexto fora da partida) em `apps/web/src/features/patients/components/active-patient-banner.test.tsx`

### Implementation for User Story 2

- [X] T029 [US2] Implementar `PatientsService` e `PatientsController` (`GET /patients/context-options` filtrando estritamente por `professionalId` do `@CurrentUser()` e `deletedAt: null`) em `apps/api/src/patients/patients.service.ts`, `patients.controller.ts` e `patients.module.ts`, registrando em `apps/api/src/app.module.ts`
- [X] T030 [US2] Reforçar validação anti-IDOR de `patientId` (carteira ativa do profissional) em `GamesService.getGameBySlug` e `GameSessionsService` (`startSession`, `listHistory`, `getSessionDetail`), derivando `origin` exclusivamente no backend em `apps/api/src/games/games.service.ts` e `apps/api/src/games/game-sessions.service.ts`
- [X] T031 [P] [US2] Implementar serviço `patientsApiService` e hook `useClinicalPatients` em `apps/web/src/features/patients/services/patients-api.service.ts` e `apps/web/src/features/patients/hooks/use-clinical-patients.ts`
- [X] T032 [US2] Implementar `ClinicalContextProvider` (`selectedPatient`, `selectPatient`, `clearPatient`, limpo automaticamente no logout) em `apps/web/src/features/patients/context/clinical-context.tsx` e integrá-lo em `apps/web/src/app/providers.tsx`
- [X] T033 [US2] Implementar `ActivePatientBanner` (com seletor de paciente fora da partida e modo bloqueado `locked` durante partida `IN_PROGRESS`) em `apps/web/src/features/patients/components/active-patient-banner.tsx` e integrá-lo em `apps/web/src/features/games/pages/games-catalog-page.tsx`, `apps/web/src/features/games/components/game-runner.tsx` e `apps/web/src/features/games/pages/game-history-page.tsx`

**Checkpoint**: Atendimento clínico presencial e modo de teste livre do profissional 100% isolados, visíveis via banner fixo e protegidos contra IDOR.

---

## Phase 5: User Story 3 - Registro Automático de Sessão Abandonada (Priority: P2)

**Goal**: Garantir que saída voluntária no meio da partida ou fechamento inesperado de aba/navegador encerrem a sessão como `ABANDONED`, preservando todas as tentativas já realizadas (inclusive quando houver 0 tentativas) e nunca sobrescrevendo uma sessão já `COMPLETED`.

**Independent Test**: Iniciar o Nível 1, responder 2 rodadas e clicar em Sair (ou disparar `pagehide`), verificando em `/jogos/historico` o status `Abandonada` com as 2 tentativas preservadas; repetir saindo com 0 tentativas e confirmar taxa `0,00%` sem erro.

### Tests for User Story 3 ⚠️

- [X] T034 [P] [US3] Adicionar testes unitários e de integração garantindo que `finishSession` com `ABANDONED` preserva tentativas parciais, trata `0` tentativas com `accuracyPercentage = 0` e nunca sobrescreve uma sessão já `COMPLETED` em `apps/api/src/games/game-sessions.service.spec.ts`
- [X] T035 [P] [US3] Criar testes RTL no `GameRunner` validando diálogo de confirmação ao clicar em Sair e disparo único de `finishSessionKeepalive` com `status: 'ABANDONED'` em `pagehide` (e cancelamento após conclusão) em `apps/web/src/features/games/components/game-runner.test.tsx`

### Implementation for User Story 3

- [X] T036 [US3] Implementar `finishSessionKeepalive` usando `fetch(..., { method: 'PATCH', headers: { Authorization, 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'ABANDONED' }), keepalive: true })` (sem token em URL) em `apps/web/src/features/games/services/games-api.service.ts`
- [X] T037 [US3] Integrar listeners `pagehide` e `visibilitychange` (com guarda de disparo único por `sessionId`) + fila simples de retry de tentativas falhas e Toast contextual no hook `useGameSession` em `apps/web/src/features/games/hooks/use-game-session.ts`
- [X] T038 [US3] Adicionar diálogo acessível de confirmação de saída voluntária e exibição de badge/status `Abandonada` em `apps/web/src/features/games/components/game-runner.tsx` e `apps/web/src/features/games/components/session-history-list.tsx`

**Checkpoint**: Sessões interrompidas voluntária ou abruptamente são preservadas com fidelidade clínica.

---

## Phase 6: User Story 4 - Acesso Restrito por Prescrição de Jogo Inteiro e Desbloqueio Sequencial para o Paciente (Priority: P2)

**Goal**: Garantir que o perfil `PACIENTE` veja apenas jogos inteiros liberados em seu `TherapeuticPlan` `ACTIVE`, progrida sequencialmente nos níveis (Nível 1 liberado; Nível `N` desbloqueado após concluir `N-1`), grave com origem `CASA_REMOTO` e receba `403 Forbidden` em qualquer tentativa de abrir jogo não liberado ou nível ainda bloqueado.

**Independent Test**: Logar como `PACIENTE` com o jogo piloto liberado no plano `ACTIVE`; confirmar que apenas jogos liberados aparecem, que Nível 2 inicia bloqueado, que concluir Nível 1 desbloqueia Nível 2 e grava `CASA_REMOTO`, e que tentar abrir jogo não liberado ou Nível 3 bloqueado retorna `403 Forbidden`.

### Tests for User Story 4 ⚠️

- [X] T039 [P] [US4] Criar testes Supertest validando listagem filtrada por plano `ACTIVE`, `403 Forbidden` ao acessar jogo não liberado ou nível bloqueado (`levelNumber > 1` sem conclusão do anterior), desbloqueio imediato do nível 2 após `COMPLETED` do nível 1 e gravação com origem `CASA_REMOTO` em `apps/api/test/games-patient-access.e2e-spec.ts`

### Implementation for User Story 4

- [X] T040 [US4] Implementar filtragem de catálogo por `TherapeuticPlan` (`status = ACTIVE`, `deletedAt = null`) e cálculo determinístico de `isUnlocked` / `isCompleted` por `patientId` em `GamesService` (`apps/api/src/games/games.service.ts`)
- [X] T041 [US4] Validar obrigatoriamente prescrição ativa + desbloqueio sequencial do nível em `GameSessionsService.startSession` para `PACIENTE` (retornando `403 Forbidden` se bloqueado ou plano pausado/inativo) em `apps/api/src/games/game-sessions.service.ts`
- [X] T042 [US4] Atualizar `LevelSelector` e `GamesCatalogPage` para exibir estado vazio orientativo quando o paciente não tiver jogos liberados, ícone de cadeado + `aria-disabled="true"` em níveis bloqueados e mensagem segura ao receber `403` em acesso direto via URL em `apps/web/src/features/games/components/level-selector.tsx` e `apps/web/src/features/games/pages/games-catalog-page.tsx`

**Checkpoint**: Regras terapêuticas do perfil `PACIENTE` aplicadas de ponta a ponta com segurança no servidor e clareza na UI.

---

## Phase 7: User Story 5 - Gestão Administrativa de Conteúdo e Suporte a Jogos Internos e Futuros Externos (Priority: P3)

**Goal**: Expor endpoints administrativos protegidos para cadastrar/atualizar jogos, níveis (validados por `GameLevelConfigSchema` com caminhos relativos) e liberação de jogos inteiros em planos terapêuticos, sem telas CRUD nesta entrega.

**Independent Test**: Chamar `PUT /admin/games/:gameId/levels/1` como `ADMIN` com uma configuração válida de 5 rodadas e confirmar que `GET /games/associacao-som-imagem` já retorna os novos estímulos; confirmar `403 Forbidden` quando chamado por `PACIENTE` ou `AUTONOMO`.

### Tests for User Story 5 ⚠️

- [X] T043 [P] [US5] Criar testes Supertest para endpoints administrativos (`POST /admin/games`, `PUT /admin/games/:gameId/levels/:levelNumber`, `POST /admin/plans/:planId/games`) validando `@Roles('ADMIN')` / `403 Forbidden`, validação Zod de caminhos relativos e validação de carteira profissional no `assignPlanGames` em `apps/api/test/admin-games.e2e-spec.ts`

### Implementation for User Story 5

- [X] T044 [US5] Implementar operações administrativas (`upsertGame`, `upsertGameLevel`, `assignPlanGames`) com validação Zod discriminada e auditoria estruturada sem dados sensíveis em `apps/api/src/games/games.service.ts`
- [X] T045 [US5] Implementar `AdminGamesController` (`POST /admin/games`, `PUT /admin/games/:gameId/levels/:levelNumber`, `POST /admin/plans/:planId/games`) com `RolesGuard` e `ZodValidationPipe` em `apps/api/src/games/admin-games.controller.ts` e registrar em `apps/api/src/games/games.module.ts`

**Checkpoint**: Gestão administrativa e extensibilidade para novos níveis/jogos prontas via API e seed.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Integração de navegação nos painéis de perfil existentes, auditoria de acessibilidade/Design System/segurança e execução completa dos gates de CI da Constitution.

- [X] T046 [P] Integrar atalhos de navegação para `/jogos` e `/jogos/historico` nos shells dos perfis `PROFISSIONAL`, `PACIENTE` e `AUTONOMO` em `apps/web/src/features/auth/pages/role-home-pages.tsx` e `apps/web/src/features/dashboard/components/dashboard-view.tsx`
- [X] T047 [P] Atualizar `docs/database/schema.md` para refletir a modelagem vigente (UUIDs, soft delete, `GameSessionAttempt` 1:N e `TherapeuticPlanGame` por jogo inteiro) mantendo a documentação sincronizada com `apps/api/prisma/schema.prisma`
- [X] T048 Auditar todos os componentes criados em `apps/web/src/features/games/` e `apps/web/src/features/patients/` garantindo zero cores hex hardcoded, conformidade com `fono-ui-design-system`, WCAG AA (teclado/foco/`aria-*`), zero anúncios e zero `any`
- [X] T049 Executar validação completa do monorepo (`pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test`) e conferir os 4 cenários ponta a ponta descritos em `specs/003-pilot-game-engine/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

1. **Setup (Phase 1)** → sem dependências.
2. **Foundational (Phase 2)** → depende de Phase 1; **BLOQUEIA** todas as User Stories (`US1–US5`).
3. **User Story 1 (Phase 3 — P1 MVP)** → depende de Phase 2.
4. **User Story 2 (Phase 4 — P1)** → depende de Phase 2 e integra com telas/services criados em US1.
5. **User Story 3 (Phase 5 — P2)** → depende do ciclo de sessão criado em US1.
6. **User Story 4 (Phase 6 — P2)** → depende de `GamesService`/`GameSessionsService` e `LevelSelector` de US1.
7. **User Story 5 (Phase 7 — P3)** → depende apenas de Phase 2 (pode rodar em paralelo com US2/US3/US4 no backend).
8. **Polish (Phase 8)** → depende da conclusão de todas as User Stories desejadas.

### Parallel Opportunities

- **Phase 2**: `T003`, `T004`, `T007` e `T013` rodam em paralelo em arquivos distintos.
- **Phase 3 (US1)**: `T014` + `T015` (testes) em paralelo; no frontend, `T020`, `T021`, `T022`, `T023` em paralelo enquanto `T016–T019` avançam no backend.
- **Phase 4 (US2)**: `T027` + `T028` em paralelo; `T031` (service/hook web) em paralelo com `T029–T030` (API).
- **Phase 5 (US3)** e **Phase 6 (US4)** e **Phase 7 (US5)**: podem avançar em paralelo após a entrega do MVP (US1).

### Parallel Example: User Story 1

```bash
# Rodada paralela 1 (Testes + Contratos/Hooks Web):
T014 (API unit specs) | T015 (SoundImageGame RTL spec) | T020 (web types/service) | T022 (useGameAudio)

# Rodada paralela 2 (Engine Piloto + Backend Controllers):
T018 (GamesController) | T023 (SoundImageGame + shuffleArray)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)
1. Completar **Phase 1 (Setup)** + **Phase 2 (Foundational)**.
2. Completar **Phase 3 (User Story 1 — Jogo Piloto + Telemetria 1:N)**.
3. **Validar MVP**: testar fluxo completo do `AUTONOMO` com áudio no Supabase Storage e telemetria gravada no PostgreSQL.

### Incremental Delivery
1. **Incremento 1 (MVP)**: Setup + Foundational + **US1** (motor piloto completo).
2. **Incremento 2 (Clínico)**: **US2** (Context Switcher + Banner fixo + anti-IDOR) + **US3** (`ABANDONED` confiável).
3. **Incremento 3 (Domiciliar & Admin)**: **US4** (prescrição + desbloqueio sequencial do `PACIENTE`) + **US5** (endpoints admin) + **Phase 8 (Polish & CI Gates)**.
