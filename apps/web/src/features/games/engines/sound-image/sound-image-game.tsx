import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, RotateCcw, CheckCircle2, HelpCircle, LogOut } from 'lucide-react';
import type { SoundImageLevelConfig, SoundImageOption } from '@fono/shared';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import type { GameEngineProps } from '../../types';
import { useGameAudio } from '../../hooks/use-game-audio';
import { shuffleArray } from './utils';

export interface SoundImageGameExtraProps {
  rng?: () => number;
  transitionDelayMs?: number;
}

export function SoundImageGame({
  levelConfig,
  resolveMediaUrl,
  onAttempt,
  onComplete,
  onAbortRequest,
  rng,
  transitionDelayMs = 850,
}: GameEngineProps<SoundImageLevelConfig> & SoundImageGameExtraProps) {
  const preparedRounds = useMemo(() => {
    const shuffledRounds = shuffleArray(levelConfig.rounds, rng);
    return shuffledRounds.map((round) => ({
      ...round,
      options: shuffleArray(round.options, rng),
    }));
  }, [levelConfig, rng]);

  const [roundIndex, setRoundIndex] = useState(0);
  const [feedback, setFeedback] = useState<{
    optionId: string;
    isCorrect: boolean;
  } | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const sequenceOrderRef = useRef(0);
  const roundStartedAtRef = useRef<number>(performance.now());
  const transitionTimerRef = useRef<number | null>(null);

  const currentRound = preparedRounds[roundIndex];
  const currentAudioUrl = currentRound ? resolveMediaUrl(currentRound.audioPath) : null;
  const audio = useGameAudio(currentAudioUrl);

  // Reproduz o áudio e reinicia o cronômetro a cada nova rodada
  useEffect(() => {
    if (!currentRound) {
      return;
    }
    roundStartedAtRef.current = performance.now();
    setFeedback(null);
    setFailedImages({});
    void audio.play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundIndex, currentRound?.stimulusId]);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const handleSelectOption = useCallback(
    (option: SoundImageOption) => {
      if (!currentRound || isTransitioning) {
        return;
      }

      const isCorrect = option.optionId === currentRound.correctOptionId;
      sequenceOrderRef.current += 1;
      const reactionTimeMs = Math.max(
        0,
        Math.round(performance.now() - roundStartedAtRef.current),
      );

      onAttempt({
        sequenceOrder: sequenceOrderRef.current,
        roundNumber: roundIndex + 1,
        stimulusId: currentRound.stimulusId,
        stimulusLabel: currentRound.stimulusLabel,
        selectedOptionId: option.optionId,
        selectedOptionLabel: option.label,
        isCorrect,
        reactionTimeMs,
      });

      setFeedback({ optionId: option.optionId, isCorrect });

      if (!isCorrect) {
        // Regra Q1: tentar até acertar na mesma rodada, mantendo o áudio disponível
        return;
      }

      setIsTransitioning(true);
      transitionTimerRef.current = window.setTimeout(() => {
        setIsTransitioning(false);
        if (roundIndex + 1 >= preparedRounds.length) {
          onComplete();
        } else {
          setRoundIndex((previous) => previous + 1);
        }
      }, transitionDelayMs);
    },
    [currentRound, isTransitioning, onAttempt, onComplete, preparedRounds.length, roundIndex, transitionDelayMs],
  );

  if (!currentRound) {
    return null;
  }

  const totalRounds = preparedRounds.length;
  const gridColsClass =
    currentRound.options.length === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : currentRound.options.length === 3
        ? 'grid-cols-1 sm:grid-cols-3'
        : 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-4';

  return (
    <section
      aria-label="Partida de Associação Som-Imagem"
      className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-xs"
    >
      {/* Cabeçalho da rodada */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Rodada {roundIndex + 1} de {totalRounds}
          </p>
          <h2 className="text-xl font-bold text-foreground">
            Ouça o som e escolha a figura correspondente
          </h2>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onAbortRequest}
          disabled={isTransitioning}
        >
          <LogOut className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Sair do jogo
        </Button>
      </div>

      {/* Barra de progresso visual com brilho sutil (shimmer) */}
      <div
        role="progressbar"
        aria-valuenow={roundIndex + 1}
        aria-valuemin={1}
        aria-valuemax={totalRounds}
        aria-label={`Progresso: rodada ${roundIndex + 1} de ${totalRounds}`}
        className="h-2.5 w-full overflow-hidden rounded-full bg-muted border border-border/40"
      >
        <div
          className="relative h-full overflow-hidden rounded-full bg-primary transition-[width] duration-500 ease-out"
          style={{ width: `${Math.round(((roundIndex + 1) / totalRounds) * 100)}%` }}
        >
          <span
            aria-hidden="true"
            className="animate-progress-shimmer absolute inset-y-0 left-0 w-1/2 pointer-events-none"
          />
        </div>
      </div>

      {/* Controle de áudio pré-gravado */}
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-background p-5">
        <Button
          type="button"
          variant="gamified"
          size="lg"
          onClick={() => void audio.play()}
          disabled={isTransitioning}
          aria-label="Ouvir som novamente"
          className="h-14 rounded-full px-8 text-base font-bold"
        >
          <Volume2 className="mr-2 h-5 w-5" aria-hidden="true" />
          {audio.status === 'playing'
            ? 'Reproduzindo som...'
            : audio.status === 'loading'
              ? 'Carregando som...'
              : 'Ouvir som'}
        </Button>

        {audio.status === 'error' && audio.errorMessage && (
          <Alert className="max-w-lg border-border bg-card text-foreground">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm">{audio.errorMessage}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void audio.play()}
              >
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                Tentar novamente
              </Button>
            </div>
          </Alert>
        )}
      </div>

      {/* Feedback acessível da última tentativa */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            'flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium',
            feedback.isCorrect
              ? 'border-primary/40 bg-primary/10 text-foreground'
              : 'border-border bg-muted text-foreground',
          )}
        >
          {feedback.isCorrect ? (
            <>
              <CheckCircle2 className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Muito bem! Você acertou!</span>
            </>
          ) : (
            <>
              <HelpCircle className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              <span>Quase lá! Ouça o som novamente e tente outra figura.</span>
            </>
          )}
        </div>
      )}

      {/* Opções visuais */}
      <div className={cn('grid gap-4', gridColsClass)}>
        {currentRound.options.map((option) => {
          const isSelected = feedback?.optionId === option.optionId;
          const isSelectedCorrect = isSelected && feedback?.isCorrect;
          const isSelectedWrong = isSelected && !feedback?.isCorrect;
          const hasImageFailed = Boolean(failedImages[option.optionId]);

          return (
            <button
              key={option.optionId}
              type="button"
              disabled={isTransitioning}
              onClick={() => handleSelectOption(option)}
              aria-label={`Selecionar ${option.label}`}
              className={cn(
                'group flex flex-col items-center justify-between gap-3 rounded-2xl border-2 bg-card-patient p-4 text-center transition-all duration-200',
                'hover:-translate-y-1 hover:border-primary/60 hover:shadow-md',
                'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                isSelectedCorrect && 'border-primary bg-primary/10',
                isSelectedWrong && 'border-destructive/60 bg-destructive/5',
                !isSelected && 'border-border',
                isTransitioning && 'cursor-not-allowed opacity-80',
              )}
            >
              <div className="flex h-36 w-full items-center justify-center overflow-hidden rounded-xl bg-background p-2">
                {!hasImageFailed ? (
                  <img
                    src={resolveMediaUrl(option.imagePath)}
                    alt={option.imageAlt}
                    onError={() =>
                      setFailedImages((previous) => ({ ...previous, [option.optionId]: true }))
                    }
                    className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1 px-2 text-center">
                    <span className="text-2xl font-bold text-primary">
                      {option.label.charAt(0).toUpperCase()}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Imagem indisponível
                    </span>
                  </div>
                )}
              </div>

              <span className="text-base font-bold text-foreground">{option.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default SoundImageGame;
