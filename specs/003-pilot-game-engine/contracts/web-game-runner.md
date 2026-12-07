# Web Architecture Contract: `GameRunner`, Engine Piloto e Context Switcher (`apps/web`)

**Feature**: `003-pilot-game-engine`  
**Design System**: Segue integralmente `fono-ui-design-system` (tokens semânticos, zero hex hardcoded, `GameCard`, WCAG AA, zero anúncios).

---

## 1. Contrato de Interface dos Jogos (`GameEngineProps`)

Todo motor interno carregado em `apps/web/src/features/games/engines/` deve implementar:

```ts
export interface GameAttemptPayload {
  sequenceOrder: number;
  roundNumber: number;
  stimulusId: string;
  stimulusLabel: string;
  selectedOptionId: string;
  selectedOptionLabel: string;
  isCorrect: boolean;
  reactionTimeMs: number;
}

export interface GameEngineProps<TConfig extends GameLevelConfig = GameLevelConfig> {
  levelConfig: TConfig;
  resolveMediaUrl: (relativePath: string) => string;
  onAttempt: (attempt: GameAttemptPayload) => void;
  onComplete: () => void;
  onAbortRequest: () => void;
}
```

- **Registry Híbrido (`game-engine-registry.ts`)**:
  - Mapa tipado `Record<string, React.LazyExoticComponent<React.ComponentType<GameEngineProps>>>`.
  - No piloto, registra `'associacao-som-imagem'` via `React.lazy(() => import('./engines/sound-image/sound-image-game'))`.
  - Se `game.runtimeType === 'EXTERNAL_IFRAME'`, o `GameRunner` renderiza um estado informativo seguro ("Modo externo preparado para próxima etapa") sem quebrar o runtime.

---

## 2. `GameRunner` (Orquestrador de Sessão e Telemetria)

Responsabilidades centralizadas em `apps/web/src/features/games/components/game-runner.tsx`:
1. Renderizar `<ActivePatientBanner locked={sessionStatus === 'IN_PROGRESS'} />` sempre que houver paciente selecionado no `ClinicalContextProvider`.
2. Exibir seletor de níveis (`LevelSelector`) respeitando `isUnlocked` e `isCompleted` vindos da API (níveis bloqueados para `PACIENTE` exibem ícone de cadeado, `aria-disabled="true"` e tooltip/texto orientativo).
3. Ao clicar em **Iniciar Nível**:
   - Chama `POST /games/sessions` via mutation do TanStack Query (`isPending` → estado de loading).
   - Monta o motor via `<Suspense fallback={<GameStageSkeleton />}>`.
4. Durante a partida (`IN_PROGRESS`):
   - Envia cada tentativa via `POST /games/sessions/:id/attempts` (mantendo fila de retry caso haja falha momentânea de rede e exibindo Toast contextual).
   - Registra listeners `pagehide` e `visibilitychange` (quando `document.visibilityState === 'hidden'`): dispara `fetch(finishUrl, { method: 'PATCH', headers: { Authorization: Bearer token, 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'ABANDONED' }), keepalive: true })` apenas uma vez por sessão.
   - Ao clicar em **Sair**, exibe diálogo de confirmação acessível; confirmando, chama `PATCH /games/sessions/:id/finish` com `status: 'ABANDONED'` e navega de volta.
5. Ao concluir (`onComplete`):
   - Cancela o handler de `ABANDONED`, chama `PATCH /games/sessions/:id/finish` com `status: 'COMPLETED'`, invalida queries de catálogo/níveis/histórico no TanStack Query e exibe `GameSummaryCard` (acertos, erros, taxa %, tempo, botão "Jogar novamente", "Próximo nível" se houver e "Voltar ao catálogo").

---

## 3. Motor Piloto: Associação Som-Imagem (`sound-image-game.tsx`)

- Ao montar com `levelConfig` (`SoundImageLevelConfig`):
  - Embaralha as 5 rodadas e embaralha as opções visuais (2, 3 ou 4) de cada rodada via `shuffleArray`.
  - Inicia o cronômetro da rodada (`performance.now()`) no momento em que o estímulo é apresentado.
- Em cada rodada:
  - Dispara reprodução do áudio (`useGameAudio`) e mantém botão grande e acessível **"Ouvir som"** (`aria-label="Ouvir som novamente"`, atalho teclado `R` opcional + foco normal por `Tab`/`Enter`/`Space`).
  - Se o áudio ou imagem falhar ao carregar, exibe alerta inline com botão **"Tentar carregar novamente"** sem travar o fluxo.
  - **Ao clicar em uma figura**:
    - Ignora cliques se `isTransitioning === true` (prevenção de duplo clique).
    - Incrementa `sequenceOrder`, calcula `reactionTimeMs` e chama `onAttempt(...)`.
    - **Se incorreta** (Clarificação Q1): exibe feedback visual gentil na opção clicada (sem punição agressiva), mantém o áudio disponível para repetição e permanece na mesma rodada até o acerto.
    - **Se correta**: exibe feedback positivo, ativa `isTransitioning = true` por ~900ms e avança para a próxima rodada (ou chama `onComplete()` após a 5ª rodada).

---

## 4. Resolução de Mídia (Supabase Storage)

- Nova variável em `apps/web/src/lib/env.ts` (`WebEnvSchema`):
  - `VITE_MEDIA_BASE_URL`: URL válida (ex.: `https://<project-ref>.supabase.co/storage/v1/object/public/fonogames-media`); em produção exige `https://`.
- Helper `resolveGameMediaUrl(relativePath: string): string`:
  - Valida com `RelativeMediaPathSchema`, remove barras redundantes e concatena `${webEnv.VITE_MEDIA_BASE_URL}/${relativePath}`.

---

## 5. Rotas Web (`apps/web/src/app/App.tsx`)

- `/jogos` (`RoleRouteGuard` para `ADMIN`, `PROFISSIONAL`, `PACIENTE`, `AUTONOMO`): Catálogo de jogos com `GameCard`, filtros básicos, `ActivePatientBanner` (para `PROFISSIONAL`) e link para histórico.
- `/jogos/:slug` (`RoleRouteGuard` para `ADMIN`, `PROFISSIONAL`, `PACIENTE`, `AUTONOMO`): Tela de execução com `GameRunner` (seletor de níveis + partida + resumo).
- `/jogos/historico` (`RoleRouteGuard` para `PROFISSIONAL`, `PACIENTE`, `AUTONOMO`): Histórico básico de sessões (exibindo status `Concluída` / `Abandonada`, taxa de acerto e detalhe expansível das tentativas por estímulo).
- Integração de links de acesso rápido nos shells de `/profissional`, `/paciente` e `/dashboard` (`AUTONOMO`).
