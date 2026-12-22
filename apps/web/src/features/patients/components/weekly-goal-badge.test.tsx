import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { WeeklyGoalProgress } from '@fono/shared';
import { WeeklyGoalBadge } from './weekly-goal-badge';

const baseGoal: WeeklyGoalProgress = {
  isEnabled: true,
  daysOfWeek: [1, 3, 5],
  reminderTime: '18:00',
  timezone: 'America/Sao_Paulo',
  targetDaysPerWeek: 3,
  completedDaysThisWeek: 1,
  remainingDaysThisWeek: 2,
  isGoalMetThisWeek: false,
  completedToday: false,
  completedDatesThisWeek: ['2026-12-21'],
  weekStartDate: '2026-12-21',
  weekEndDate: '2026-12-27',
  patientNotificationsEnabled: true,
};

describe('WeeklyGoalBadge', () => {
  it('exibe estado "Sem meta semanal configurada" quando desativada', () => {
    const onConfigure = vi.fn();
    render(
      <WeeklyGoalBadge
        weeklyGoal={{ ...baseGoal, isEnabled: false, targetDaysPerWeek: 0, daysOfWeek: [] }}
        onConfigureClick={onConfigure}
      />,
    );

    expect(screen.getByText(/Sem meta semanal configurada/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Configurar/i })).toBeTruthy();
  });

  it('exibe progresso "1/3 esta semana" e agenda quando em andamento', () => {
    render(<WeeklyGoalBadge weeklyGoal={baseGoal} />);

    expect(screen.getByText('1/3 esta semana')).toBeTruthy();
    expect(screen.getByText(/Seg, Qua, Sex • 18:00/i)).toBeTruthy();
  });

  it('exibe "Meta concluída" quando a meta semanal foi atingida', () => {
    render(
      <WeeklyGoalBadge
        weeklyGoal={{
          ...baseGoal,
          completedDaysThisWeek: 3,
          remainingDaysThisWeek: 0,
          isGoalMetThisWeek: true,
        }}
      />,
    );

    expect(screen.getByText('Meta concluída')).toBeTruthy();
    expect(screen.getByText('3/3')).toBeTruthy();
  });
});
