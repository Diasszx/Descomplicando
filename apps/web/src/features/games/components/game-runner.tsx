import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Volume2, VolumeX } from 'lucide-react';
import type { GameDetailResponse, GameLevelDetail } from '@fono/shared';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { resolveGameMediaUrl } from '@/lib/media-url';
import { ActivePatientBanner } from '@/features/patients/components/active-patient-banner';
import { useClinicalContext } from '@/features/patients/context/clinical-context';
import { useGameSession } from '../hooks/use-game-session';
import { useGameFeedbackSounds } from '../hooks/use-game-feedback-sounds';
import type { GameAttemptPayload } from '../types';
import { GAME_ENGINE_REGISTRY } from './game-engine-registry';
import { LevelSelector } from './level-selector';
import { GameSummaryCard } from './game-summary-card';

export interface GameRunnerProps {
  game: GameDetailResponse;
}

export function GameRunner({ game }: GameRunnerProps) {
  const navigate = useNavigate();
  const { selectedPatient } = useClinicalContext();
  const session = useGameSession();
  const feedbackSounds = useGameFeedbackSounds();

  const [selectedLevel, setSelectedLevel] = useState<GameLevelDetail | null>(null);
  const [showAbortConfirm, setShowAbortConfirm] = useState(false);
  const playedSummaryIdRef = useRef<string | null>(null);

  // Toca o som de fase concluída somente quando a tela "Parabéns! Fase concluída" for carregada
  useEffect(() => {
    const completedSummaryId = session.completedSummary?.id ?? null;
    if (!completedSummaryId) {
      playedSummaryIdRef.current = null;
      return;
    }
    if (playedSummaryIdRef.current === completedSummaryId) {
      return;
    }
    playedSummaryIdRef.current = completedSummaryId;
    feedbackSounds.playLevelComplete();
  }, [feedbackSounds, session.completedSummary?.id]);

  const handleStartLevel = useCallback(
    async (level: GameLevelDetail) => {
      setSelectedLevel(level);
      setShowAbortConfirm(false);
      await session.startSession({
        gameId: game.id,
        levelId: level.id,
        patientId: selectedPatient?.id,
      });
    },
    [game.id, selectedPatient?.id, session],
  );

  const handleAttempt = useCallback(
    (attempt: GameAttemptPayload) => {
      if (attempt.isCorrect) {
        feedbackSounds.playSuccess();
      } else {
        feedbackSounds.playError();
      }
      session.recordAttempt(attempt);
    },
    [feedbackSounds, session],
  );

  const handleComplete = useCallback(() => {
    void session.finishActiveSession('COMPLETED');
  }, [session]);

  const handleConfirmAbort = useCallback(async () => {
    setShowAbortConfirm(false);
    try {
      await session.finishActiveSession('ABANDONED');
    } finally {
      setSelectedLevel(null);
    }
  }, [session]);

  const handleReplay = useCallback(() => {
    if (!selectedLevel) {
      return;
    }
    void handleStartLevel(selectedLevel);
  }, [handleStartLevel, selectedLevel]);

  const nextLevel = selectedLevel
    ? game.levels.find((item) => item.levelNumber === selectedLevel.levelNumber + 1) ?? null
    : null;

  const handleNextLevel = useCallback(() => {
    if (!nextLevel) {
      return;
    }
    void handleStartLevel(nextLevel);
  }, [handleStartLevel, nextLevel]);

  const isPlaying = Boolean(session.activeSession && selectedLevel);
  const EngineComponent = GAME_ENGINE_REGISTRY[game.slug];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1">
          <ActivePatientBanner locked={isPlaying} />
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={feedbackSounds.toggleMute}
          aria-pressed={feedbackSounds.isMuted}
          aria-label={
            feedbackSounds.isMuted ? 'Ativar efeitos sonoros' : 'Silenciar efeitos sonoros'
          }
        >
          {feedbackSounds.isMuted ? (
            <>
              <VolumeX className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Efeitos silenciados
            </>
          ) : (
            <>
              <Volume2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Efeitos sonoros ativos
            </>
          )}
        </Button>
      </div>

      {session.syncWarning && (
        <Alert className="border-border bg-card text-foreground">
          <p className="text-sm">{session.syncWarning}</p>
        </Alert>
      )}

      {session.startError && (
        <Alert variant="destructive">
          <p className="text-sm">
            {axios.isAxiosError(session.startError) &&
            typeof (session.startError.response?.data as { message?: unknown } | undefined)?.message ===
              'string'
              ? (session.startError.response?.data as { message: string }).message
              : 'Não foi possível iniciar a sessão deste nível. Verifique suas permissões e tente novamente.'}
          </p>
        </Alert>
      )}

      {session.finishError && (
        <Alert variant="destructive">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">
              Falha temporária ao salvar o encerramento da partida.
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void session.finishActiveSession('COMPLETED')}
            >
              Tentar salvar novamente
            </Button>
          </div>
        </Alert>
      )}

      {/* Diálogo acessível de confirmação de saída voluntária */}
      {showAbortConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="abort-dialog-title"
          className="rounded-2xl border border-border bg-card p-5 shadow-md"
        >
          <h3 id="abort-dialog-title" className="text-base font-bold text-foreground">
            Deseja sair desta partida?
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            As tentativas já realizadas serão salvas e a sessão ficará registrada como Abandonada.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={session.isFinishing}
              onClick={() => void handleConfirmAbort()}
            >
              {session.isFinishing ? 'Salvando...' : 'Sim, sair e salvar progresso'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowAbortConfirm(false)}
            >
              Continuar jogando
            </Button>
          </div>
        </div>
      )}

      {/* Estado 1: Resumo de fase concluída */}
      {session.completedSummary ? (
        <GameSummaryCard
          summary={session.completedSummary}
          hasNextLevel={Boolean(nextLevel)}
          onReplay={handleReplay}
          onNextLevel={handleNextLevel}
          onBackToCatalog={() => {
            session.resetSummary();
            navigate('/jogos');
          }}
        />
      ) : isPlaying && selectedLevel ? (
        /* Estado 2: Partida ativa */
        game.runtimeType === 'EXTERNAL_IFRAME' ? (
          <Alert className="border-border bg-card text-foreground">
            <p className="text-sm">
              Este jogo utiliza execução externa (modo preparado para a próxima etapa da plataforma).
            </p>
          </Alert>
        ) : EngineComponent ? (
          <Suspense
            fallback={
              <div className="space-y-4 rounded-2xl border border-border bg-card p-6">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-40 w-full" />
                <div className="grid grid-cols-2 gap-4">
                  <Skeleton className="h-44 w-full" />
                  <Skeleton className="h-44 w-full" />
                </div>
              </div>
            }
          >
            <EngineComponent
              levelConfig={selectedLevel.config}
              resolveMediaUrl={resolveGameMediaUrl}
              onAttempt={handleAttempt}
              onComplete={handleComplete}
              onAbortRequest={() => setShowAbortConfirm(true)}
            />
          </Suspense>
        ) : (
          <Alert variant="destructive">
            <p className="text-sm">Motor interno não registrado para o jogo "{game.slug}".</p>
          </Alert>
        )
      ) : (
        /* Estado 3: Seleção de nível */
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-foreground">Escolha o nível</h2>
            <p className="text-sm text-muted-foreground">
              {game.description ?? 'Selecione uma fase abaixo para começar.'}
            </p>
          </div>

          <LevelSelector
            levels={game.levels}
            isStarting={session.isStarting}
            onSelectLevel={(level) => void handleStartLevel(level)}
          />
        </div>
      )}
    </div>
  );
}
