import * as React from 'react';
import { Gamepad2, Mic, Play } from 'lucide-react';
import { cn } from '@/lib/utils';

export type GameCategoryTheme = 'rose' | 'emerald' | 'purple' | 'blue' | 'amber';
export type GameKindBadge = 'Jogo' | 'Exercício';
export type GameLevelProgressStatus = 'completed' | 'in_progress' | 'pending';

export interface GameCardLevelProgress {
  levelNumber: number;
  label: string;
  status: GameLevelProgressStatus;
  percentage: number;
}

export interface GameCardProgress {
  label: string;
  levels: readonly GameCardLevelProgress[];
  percentage?: number | undefined;
  hint?: string | undefined;
}

export interface GameCardProps extends React.HTMLAttributes<HTMLDivElement> {
  id?: string;
  title: string;
  itemsCount: number;
  unitLabel?: string;
  category?: string;
  theme?: GameCategoryTheme;
  imageUrl?: string;
  imageAlt?: string;
  difficultyBadge?: string;
  kindBadge?: GameKindBadge;
  skills?: readonly string[];
  progress?: GameCardProgress | undefined;
  actionLabel?: string;
  footerMeta?: string;
  onPlay?: () => void;
}

const THEME_GRADIENTS: Record<GameCategoryTheme, string> = {
  rose: 'from-game-rose-from to-game-rose-to',
  emerald: 'from-game-emerald-from to-game-emerald-to',
  purple: 'from-game-purple-from to-game-purple-to',
  blue: 'from-game-blue-from to-game-blue-to',
  amber: 'from-game-amber-from to-game-amber-to',
};

export const GameCard = React.forwardRef<HTMLDivElement, GameCardProps>(
  (
    {
      title,
      itemsCount,
      unitLabel = 'Exercícios',
      category = 'Fonoaudiologia',
      theme = 'emerald',
      imageUrl,
      imageAlt = '',
      difficultyBadge,
      kindBadge,
      skills,
      progress,
      actionLabel = 'Jogar',
      footerMeta,
      onPlay,
      className,
      onClick,
      ...props
    },
    ref,
  ) => {
    const handleAction = () => {
      if (onPlay) {
        onPlay();
      } else if (onClick) {
        (onClick as () => void)();
      }
    };

    const metaText = footerMeta ?? `${itemsCount} ${unitLabel}`;

    return (
      <article
        ref={ref}
        role="button"
        tabIndex={0}
        aria-label={`Iniciar ${title}, ${metaText}`}
        onClick={handleAction}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleAction();
          }
        }}
        className={cn(
          'group relative flex h-full flex-col p-4 bg-card text-card-foreground rounded-2xl border border-border shadow-sm',
          'hover:-translate-y-1.5 hover:shadow-lg',
          'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          'cursor-pointer transition-all duration-300 ease-out select-none',
          className,
        )}
        {...props}
      >
        {/* Banner Ilustrado Superior */}
        <div
          className={cn(
            'relative w-full h-44 shrink-0 rounded-xl overflow-hidden flex items-center justify-center bg-gradient-to-br border border-border/50 shadow-xs',
            !imageUrl && 'p-4',
            THEME_GRADIENTS[theme],
          )}
        >
          {kindBadge && (
            <span
              className={cn(
                'absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide shadow-sm backdrop-blur-xs',
                kindBadge === 'Exercício'
                  ? 'bg-warm-coral-strong text-warm-coral-foreground border border-warm-peach/35'
                  : 'bg-primary text-primary-foreground border border-topbar-foreground/20',
              )}
            >
              {kindBadge === 'Exercício' ? (
                <Mic className="h-3.5 w-3.5 shrink-0 text-warm-amber-subtle" aria-hidden="true" />
              ) : (
                <Gamepad2 className="h-3.5 w-3.5 shrink-0 text-warm-amber" aria-hidden="true" />
              )}
              <span>{kindBadge}</span>
            </span>
          )}

          {difficultyBadge && (
            <span
              className={cn(
                'absolute top-2.5 z-10 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-card/90 text-card-foreground border border-border/60 shadow-xs backdrop-blur-xs',
                kindBadge ? 'right-2.5' : 'left-2.5',
              )}
            >
              {difficultyBadge}
            </span>
          )}

          {imageUrl ? (
            <img
              src={imageUrl}
              alt={imageAlt || title}
              className="w-full h-full object-cover object-center group-hover:scale-108 transition-transform duration-300 ease-out pointer-events-none"
              loading="lazy"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-primary-foreground/20 text-primary-foreground flex items-center justify-center text-2xl font-bold group-hover:scale-110 transition-transform duration-300">
              {title.charAt(0)}
            </div>
          )}
        </div>

        {/* Informações, Habilidades e Botão de Ação */}
        <div className="flex flex-1 flex-col pt-3">
          <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
            {category}
          </div>
          <h3 className="font-bold text-base text-card-foreground line-clamp-1 group-hover:text-primary transition-colors duration-200 mt-0.5">
            {title}
          </h3>

          {skills && skills.length > 0 && (
            <div
              className="mt-2.5 flex flex-wrap gap-1.5"
              aria-label="Habilidades trabalhadas"
            >
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center rounded-full bg-warm-peach text-warm-peach-foreground border border-warm-peach-border px-2.5 py-0.5 text-[11px] font-semibold leading-tight"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}

          {progress && (
            <div className="mt-3 pt-2.5 border-t border-border/40 space-y-2.5">
              <div className="text-[11px] font-semibold text-muted-foreground">
                {progress.label}
              </div>

              {progress.levels.length > 0 && (
                <div className="space-y-2" aria-label="Progresso por nível">
                  {progress.levels.map((lvl) => {
                    const safePct = Math.max(0, Math.min(100, Math.round(lvl.percentage)));
                    const fillToneClass =
                      safePct >= 80
                        ? 'bg-status-easy'
                        : safePct >= 50
                          ? 'bg-primary'
                          : safePct > 0
                            ? 'bg-warm-amber'
                            : 'bg-muted';
                    const textToneClass =
                      safePct >= 80
                        ? 'text-status-easy'
                        : safePct >= 50
                          ? 'text-primary'
                          : safePct > 0
                            ? 'text-warm-amber-subtle-foreground'
                            : 'text-muted-foreground';

                    return (
                      <div key={`${lvl.levelNumber}-${lvl.label}`} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-foreground truncate">
                            {lvl.label}
                          </span>
                          <span className={cn('font-extrabold tabular-nums shrink-0', textToneClass)}>
                            {safePct}%
                          </span>
                        </div>
                        <div
                          role="progressbar"
                          aria-valuenow={safePct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`Evolução em ${title} — ${lvl.label}: ${safePct}%`}
                          className="h-2 w-full rounded-full bg-muted overflow-hidden"
                        >
                          <div
                            className={cn(
                              'h-full rounded-full transition-all duration-300 ease-out',
                              fillToneClass,
                            )}
                            style={{ width: `${safePct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {progress.hint && (
                <p className="text-[10px] text-muted-foreground leading-snug">
                  {progress.hint}
                </p>
              )}
            </div>
          )}

          <div className="mt-auto flex items-center justify-between pt-3 border-t border-border/40">
            <span className="text-xs font-medium text-foreground/80">
              {metaText}
            </span>

            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              className={cn(
                'h-9 w-9 group-hover:w-28 rounded-full bg-primary text-primary-foreground border-b-4 border-primary-hover flex items-center justify-center overflow-hidden shadow-xs',
                'group-hover:bg-primary/95 group-hover:shadow-sm group-active:translate-y-[2px] group-active:border-b-2 transition-all duration-300 ease-out',
              )}
            >
              <Play className="w-4 h-4 shrink-0 fill-current translate-x-0.5 group-hover:translate-x-0 transition-transform duration-300" />
              <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap text-xs font-bold group-hover:max-w-[72px] group-hover:opacity-100 group-hover:ml-1.5 transition-all duration-300 ease-out">
                {actionLabel}
              </span>
            </button>
          </div>
        </div>
      </article>
    );
  },
);

GameCard.displayName = 'GameCard';
