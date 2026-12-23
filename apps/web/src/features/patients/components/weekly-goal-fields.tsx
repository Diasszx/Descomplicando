import * as React from 'react';
import { DEFAULT_WEEKLY_GOAL_TIMEZONE_LABEL } from '@fono/shared';
import { AlertCircle, Bell, Clock } from 'lucide-react';

const WEEKDAY_OPTIONS = [
  { value: 1, shortLabel: 'Seg', fullLabel: 'Segunda-feira' },
  { value: 2, shortLabel: 'Ter', fullLabel: 'Terça-feira' },
  { value: 3, shortLabel: 'Qua', fullLabel: 'Quarta-feira' },
  { value: 4, shortLabel: 'Qui', fullLabel: 'Quinta-feira' },
  { value: 5, shortLabel: 'Sex', fullLabel: 'Sexta-feira' },
  { value: 6, shortLabel: 'Sáb', fullLabel: 'Sábado' },
  { value: 7, shortLabel: 'Dom', fullLabel: 'Domingo' },
] as const;

export interface WeeklyGoalFieldsProps {
  daysOfWeek: number[];
  reminderTime: string | null | undefined;
  onChange: (next: { daysOfWeek: number[]; reminderTime: string | null }) => void;
  errorMessage?: string | undefined;
}

export const WeeklyGoalFields: React.FC<WeeklyGoalFieldsProps> = ({
  daysOfWeek,
  reminderTime,
  onChange,
  errorMessage,
}) => {
  const selectedDays = React.useMemo(
    () => Array.from(new Set(daysOfWeek)).sort((a, b) => a - b),
    [daysOfWeek],
  );
  const targetCount = selectedDays.length;

  const handleToggleDay = (dayValue: number) => {
    const exists = selectedDays.includes(dayValue);
    const nextDays = exists
      ? selectedDays.filter((day) => day !== dayValue)
      : [...selectedDays, dayValue].sort((a, b) => a - b);

    const nextTime =
      nextDays.length > 0
        ? reminderTime && reminderTime.trim().length > 0
          ? reminderTime
          : '18:00'
        : null;

    onChange({ daysOfWeek: nextDays, reminderTime: nextTime });
  };

  return (
    <div className="space-y-3 pt-2 border-t border-border">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-primary" aria-hidden="true" />
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
            Meta Semanal &amp; Lembretes no Android
          </h3>
        </div>
        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
          {targetCount > 0 ? `Meta: ${targetCount}x por semana` : 'Sem meta semanal'}
        </span>
      </div>

      <p className="text-[11px] text-muted-foreground">
        Selecione os dias em que o paciente deve praticar em casa. A quantidade de dias define
        automaticamente a meta semanal e os lembretes push no aplicativo Android.
      </p>

      <div
        role="group"
        aria-label="Dias da semana para lembretes"
        className="flex flex-wrap gap-2"
      >
        {WEEKDAY_OPTIONS.map((day) => {
          const isSelected = selectedDays.includes(day.value);
          return (
            <button
              key={day.value}
              type="button"
              aria-pressed={isSelected}
              aria-label={day.fullLabel}
              onClick={() => handleToggleDay(day.value)}
              className={`h-9 min-w-[3.25rem] px-3 rounded-xl text-xs font-bold border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isSelected
                  ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                  : 'bg-card text-foreground border-border hover:border-primary/40'
              }`}
            >
              {day.shortLabel}
            </button>
          );
        })}
      </div>

      {targetCount > 0 && (
        <div className="max-w-xs pt-1">
          <label
            htmlFor="patient-weekly-goal-time"
            className="flex items-center gap-1.5 text-xs font-semibold text-foreground mb-1"
          >
            <Clock className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
            <span>Horário do lembrete ({DEFAULT_WEEKLY_GOAL_TIMEZONE_LABEL}) *</span>
          </label>
          <input
            id="patient-weekly-goal-time"
            type="time"
            value={reminderTime ?? ''}
            onChange={(event) =>
              onChange({
                daysOfWeek: selectedDays,
                reminderTime: event.target.value || null,
              })
            }
            aria-invalid={Boolean(errorMessage)}
            className="w-full h-10 px-3 text-sm rounded-xl bg-card-patient border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground"
          />
        </div>
      )}

      {errorMessage && (
        <p className="text-[11px] text-destructive flex items-center gap-1">
          <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
          {errorMessage}
        </p>
      )}
    </div>
  );
};
