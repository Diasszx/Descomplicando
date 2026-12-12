import { useEffect } from 'react';
import { Trophy, RotateCcw, ArrowRight, ArrowLeft, Star, Sparkles } from 'lucide-react';
import type { GameSessionSummary } from '@fono/shared';
import { Button } from '@/components/ui/button';
import { AnimatedCounter } from '@/components/ui/animated-counter';
import { triggerCelebrationConfetti } from '@/lib/confetti';
import { cn } from '@/lib/utils';

export interface GameSummaryCardProps {
  summary: GameSessionSummary;
  hasNextLevel: boolean;
  onReplay: () => void;
  onNextLevel: () => void;
  onBackToCatalog: () => void;
}

function computeEarnedStars(accuracyPercentage: number): 0 | 1 | 2 | 3 {
  if (accuracyPercentage >= 90) return 3;
  if (accuracyPercentage >= 60) return 2;
  if (accuracyPercentage > 0) return 1;
  return 0;
}

function computeEarnedXp(correctCount: number, stars: number): number {
  return Math.max(10, correctCount * 15 + stars * 20);
}

export function GameSummaryCard({
  summary,
  hasNextLevel,
  onReplay,
  onNextLevel,
  onBackToCatalog,
}: GameSummaryCardProps) {
  const earnedStars = computeEarnedStars(summary.accuracyPercentage);
  const earnedXp = computeEarnedXp(summary.correctCount, earnedStars);

  useEffect(() => {
    triggerCelebrationConfetti();
  }, [summary.id]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onBackToCatalog();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onBackToCatalog]);

  const handleContinue = () => {
    if (hasNextLevel) {
      onNextLevel();
    } else {
      onBackToCatalog();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-xs overflow-y-auto"
      role="presentation"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="victory-modal-title"
        aria-label="Resumo da partida concluída"
        className="animate-modal-in relative flex w-full max-w-2xl flex-col items-center gap-6 rounded-3xl border border-border bg-card p-6 sm:p-8 text-center text-card-foreground shadow-xl"
      >
        {/* Troféu + Estrelas conquistadas uma por uma */}
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/15 text-primary shadow-xs">
            <Trophy className="h-8 w-8" aria-hidden="true" />
          </div>

          <div
            className="flex items-center justify-center gap-2.5"
            aria-label={`Você conquistou ${earnedStars} de 3 estrelas`}
          >
            {[1, 2, 3].map((starIndex) => {
              const isEarned = starIndex <= earnedStars;
              const isCenter = starIndex === 2;
              return (
                <Star
                  key={starIndex}
                  aria-hidden="true"
                  style={isEarned ? { animationDelay: `${starIndex * 240}ms` } : undefined}
                  className={cn(
                    'transition-colors',
                    isCenter ? 'h-11 w-11 -translate-y-1.5' : 'h-9 w-9',
                    isEarned
                      ? 'animate-star-pop text-brand-amber fill-brand-amber drop-shadow-xs'
                      : 'text-muted-foreground/30',
                  )}
                />
              );
            })}
          </div>
        </div>

        {/* Título + Pílula de XP ganho */}
        <div className="space-y-2">
          <h2 id="victory-modal-title" className="text-2xl font-extrabold text-foreground">
            Parabéns! Fase concluída
          </h2>
          <p className="text-sm text-muted-foreground">
            {summary.gameName} — {summary.levelTitle}
          </p>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-brand-amber/40 bg-brand-amber/15 px-3.5 py-1 text-xs font-extrabold text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-brand-amber" aria-hidden="true" />
            <span>
              +<AnimatedCounter value={earnedXp} delayMs={350} /> XP ganho
            </span>
          </div>
        </div>

        {/* Métricas da partida */}
        <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
          <div
            style={{ animationDelay: '0ms' }}
            className="animate-stagger-in rounded-2xl border border-border bg-background p-4"
          >
            <p className="text-xs font-medium text-muted-foreground">Acertos</p>
            <p className="mt-1 text-2xl font-bold text-foreground">
              <AnimatedCounter value={summary.correctCount} delayMs={100} />
            </p>
          </div>
          <div
            style={{ animationDelay: '50ms' }}
            className="animate-stagger-in rounded-2xl border border-border bg-background p-4"
          >
            <p className="text-xs font-medium text-muted-foreground">Erros</p>
            <p className="mt-1 text-2xl font-bold text-foreground">
              <AnimatedCounter value={summary.errorCount} delayMs={150} />
            </p>
          </div>
          <div
            style={{ animationDelay: '100ms' }}
            className="animate-stagger-in rounded-2xl border border-border bg-background p-4"
          >
            <p className="text-xs font-medium text-muted-foreground">Taxa de Acerto</p>
            <p className="mt-1 text-2xl font-bold text-primary">
              <AnimatedCounter value={Math.round(summary.accuracyPercentage)} delayMs={200} />%
            </p>
          </div>
          <div
            style={{ animationDelay: '150ms' }}
            className="animate-stagger-in rounded-2xl border border-border bg-background p-4"
          >
            <p className="text-xs font-medium text-muted-foreground">Tempo</p>
            <p className="mt-1 text-2xl font-bold text-foreground">
              <AnimatedCounter value={summary.durationSeconds} delayMs={250} />s
            </p>
          </div>
        </div>

        {/* Botões de ação — CTA principal 3D "Continuar" */}
        <div className="flex w-full flex-col items-center gap-3 pt-1">
          <Button
            type="button"
            variant="gamified"
            size="lg"
            onClick={handleContinue}
            className="w-full max-w-xs rounded-2xl text-base"
          >
            <span>Continuar</span>
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onReplay} className="rounded-xl">
              <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Jogar novamente
            </Button>

            {hasNextLevel && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onBackToCatalog}
                className="rounded-xl"
              >
                <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Voltar ao catálogo
              </Button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
