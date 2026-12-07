import { Trophy, RotateCcw, ArrowRight, ArrowLeft } from 'lucide-react';
import type { GameSessionSummary } from '@fono/shared';
import { Button } from '@/components/ui/button';

export interface GameSummaryCardProps {
  summary: GameSessionSummary;
  hasNextLevel: boolean;
  onReplay: () => void;
  onNextLevel: () => void;
  onBackToCatalog: () => void;
}

export function GameSummaryCard({
  summary,
  hasNextLevel,
  onReplay,
  onNextLevel,
  onBackToCatalog,
}: GameSummaryCardProps) {
  return (
    <section
      aria-label="Resumo da partida concluída"
      className="flex flex-col items-center gap-6 rounded-2xl border border-border bg-card p-8 text-center text-card-foreground shadow-xs"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/15 text-primary">
        <Trophy className="h-8 w-8" aria-hidden="true" />
      </div>

      <div className="space-y-1">
        <h2 className="text-2xl font-bold text-foreground">Parabéns! Fase concluída</h2>
        <p className="text-sm text-muted-foreground">
          {summary.gameName} — {summary.levelTitle}
        </p>
      </div>

      <div className="grid w-full max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-background p-4">
          <p className="text-xs font-medium text-muted-foreground">Acertos</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{summary.correctCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-background p-4">
          <p className="text-xs font-medium text-muted-foreground">Erros</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{summary.errorCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-background p-4">
          <p className="text-xs font-medium text-muted-foreground">Taxa de Acerto</p>
          <p className="mt-1 text-2xl font-bold text-primary">
            {summary.accuracyPercentage.toFixed(0)}%
          </p>
        </div>
        <div className="rounded-xl border border-border bg-background p-4">
          <p className="text-xs font-medium text-muted-foreground">Tempo</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{summary.durationSeconds}s</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button type="button" variant="outline" onClick={onReplay}>
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Jogar novamente
        </Button>

        {hasNextLevel && (
          <Button type="button" onClick={onNextLevel}>
            Próximo nível
            <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
          </Button>
        )}

        <Button type="button" variant="secondary" onClick={onBackToCatalog}>
          <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Voltar ao catálogo
        </Button>
      </div>
    </section>
  );
}
