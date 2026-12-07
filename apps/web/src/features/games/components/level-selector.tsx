import { CheckCircle2, Lock, Play } from 'lucide-react';
import type { GameLevelDetail } from '@fono/shared';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export interface LevelSelectorProps {
  levels: GameLevelDetail[];
  isStarting: boolean;
  onSelectLevel: (level: GameLevelDetail) => void;
}

export function LevelSelector({ levels, isStarting, onSelectLevel }: LevelSelectorProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {levels.map((level, index) => {
        const locked = !level.isUnlocked;
        return (
          <div
            key={level.id}
            style={{ animationDelay: `${index * 50}ms` }}
            className={cn(
              'animate-stagger-in flex flex-col justify-between gap-4 rounded-2xl border p-5 transition-all duration-300 ease-out',
              locked
                ? 'border-border bg-muted/40 text-muted-foreground'
                : 'group border-border bg-card text-card-foreground shadow-xs hover:-translate-y-1 hover:shadow-md',
            )}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Badge variant={level.isCompleted ? 'default' : 'secondary'}>
                  {level.difficultyLabel}
                </Badge>
                {level.isCompleted ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Concluído
                  </span>
                ) : locked ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    Bloqueado
                  </span>
                ) : null}
              </div>

              <h3 className="text-lg font-bold text-foreground">{level.title}</h3>
              <p className="text-sm text-muted-foreground">
                {level.config.rounds.length} rodadas interativas com áudio pré-gravado.
              </p>
            </div>

            {locked ? (
              <Button
                type="button"
                variant="outline"
                disabled
                aria-disabled="true"
                className="w-full"
              >
                <Lock className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Conclua o nível anterior
              </Button>
            ) : (
              <Button
                type="button"
                variant="gamified"
                disabled={isStarting}
                onClick={() => onSelectLevel(level)}
                className="w-full rounded-xl transition-all duration-300 ease-out group-hover:scale-[1.03] group-hover:shadow-md group-hover:bg-primary/95"
              >
                <Play
                  className="mr-1.5 h-4 w-4 transition-transform duration-300 group-hover:scale-110 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
                {isStarting ? 'Iniciando...' : `Iniciar Nível ${level.levelNumber}`}
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
