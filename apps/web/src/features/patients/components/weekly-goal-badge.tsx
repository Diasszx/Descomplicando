import * as React from 'react';
import { Bell, BellOff, CheckCircle2 } from 'lucide-react';
import type { WeeklyGoalProgress } from '@fono/shared';

const DAY_LABELS: Record<number, string> = {
  1: 'Seg',
  2: 'Ter',
  3: 'Qua',
  4: 'Qui',
  5: 'Sex',
  6: 'Sáb',
  7: 'Dom',
};

export interface WeeklyGoalBadgeProps {
  weeklyGoal?: WeeklyGoalProgress | null | undefined;
  onConfigureClick?: () => void;
}

export const WeeklyGoalBadge: React.FC<WeeklyGoalBadgeProps> = ({
  weeklyGoal,
  onConfigureClick,
}) => {
  if (!weeklyGoal || !weeklyGoal.isEnabled || weeklyGoal.targetDaysPerWeek === 0) {
    return (
      <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-background border border-border/60">
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <BellOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Sem meta semanal configurada</span>
        </div>
        {onConfigureClick && (
          <button
            type="button"
            onClick={onConfigureClick}
            className="text-[11px] font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            Configurar
          </button>
        )}
      </div>
    );
  }

  const daysText = weeklyGoal.daysOfWeek
    .map((day) => DAY_LABELS[day] ?? '')
    .filter(Boolean)
    .join(', ');

  const progressText = `${weeklyGoal.completedDaysThisWeek}/${weeklyGoal.targetDaysPerWeek} esta semana`;

  return (
    <div
      className={`p-2.5 rounded-xl border space-y-1.5 ${
        weeklyGoal.isGoalMetThisWeek
          ? 'bg-accent/10 border-accent/40'
          : 'bg-background border-border/60'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-foreground">
          {weeklyGoal.isGoalMetThisWeek ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
          ) : (
            <Bell className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
          )}
          <span>
            {weeklyGoal.isGoalMetThisWeek ? 'Meta concluída' : progressText}
          </span>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-card border border-border font-semibold text-foreground">
          {weeklyGoal.completedDaysThisWeek}/{weeklyGoal.targetDaysPerWeek}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
        <span className="truncate">
          {daysText}
          {weeklyGoal.reminderTime ? ` • ${weeklyGoal.reminderTime}` : ''}
        </span>
        {onConfigureClick && (
          <button
            type="button"
            onClick={onConfigureClick}
            className="font-semibold text-primary hover:underline shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            Editar
          </button>
        )}
      </div>
    </div>
  );
};
