import type { GameSessionOrigin, GameSessionStatus, GameSessionSummary, VoiceTmfSessionSummary } from '@fono/shared';

export type CalendarActivityKind = 'jogo' | 'exercicio';

export interface CalendarActivityEntry {
  id: string;
  kind: CalendarActivityKind;
  title: string;
  subtitle: string;
  startedAt: string;
  dateKey: string;
  origin: GameSessionOrigin;
  status: GameSessionStatus;
  accuracyPercentage?: number;
  correctCount?: number;
  errorCount?: number;
  durationSeconds?: number;
  averageDurationMs?: number;
  minDurationSeconds?: number;
  maxDurationSeconds?: number;
  withinRangeCount?: number;
  attemptsCount?: number;
}

export interface CalendarDayCell {
  dateKey: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  date: Date;
}

export interface CalendarGameSummary {
  title: string;
  kind: CalendarActivityKind;
  sessionsCount: number;
}

export interface CalendarEngagementStats {
  activeDaysInMonth: number;
  sessionsInMonth: number;
  currentStreakDays: number;
  longestStreakDays: number;
  averageAccuracyInMonth: number | null;
  gamesSummaryInMonth: CalendarGameSummary[];
}

export function toLocalDateKey(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [yearStr, monthStr, dayStr] = dateKey.split('-');
  const year = Number(yearStr) || 1970;
  const month = Number(monthStr) || 1;
  const day = Number(dayStr) || 1;
  return new Date(year, month - 1, day);
}

export function buildCalendarActivities(
  gameSessions: readonly GameSessionSummary[],
  tmfSessions: readonly VoiceTmfSessionSummary[],
): CalendarActivityEntry[] {
  const mappedGames: CalendarActivityEntry[] = gameSessions
    .map((session) => ({
      id: `game-${session.id}`,
      kind: 'jogo' as const,
      title: session.gameName,
      subtitle: session.levelTitle,
      startedAt: session.startedAt,
      dateKey: toLocalDateKey(session.startedAt),
      origin: session.origin,
      status: session.status,
      accuracyPercentage: session.accuracyPercentage,
      correctCount: session.correctCount,
      errorCount: session.errorCount,
      durationSeconds: session.durationSeconds,
    }))
    .filter((item) => item.dateKey !== '');

  const mappedTmf: CalendarActivityEntry[] = tmfSessions
    .map((session) => ({
      id: `tmf-${session.id}`,
      kind: 'exercicio' as const,
      title: 'Tempo Máximo de Fonação (TMF)',
      subtitle: `Fonema ${session.targetPhoneme}`,
      startedAt: session.startedAt,
      dateKey: toLocalDateKey(session.startedAt),
      origin: session.origin,
      status: session.status,
      averageDurationMs: session.averageDurationMs,
      minDurationSeconds: session.minDurationSeconds,
      maxDurationSeconds: session.maxDurationSeconds,
      withinRangeCount: session.withinRangeCount,
      attemptsCount: session.attemptsCount,
    }))
    .filter((item) => item.dateKey !== '');

  return [...mappedGames, ...mappedTmf].sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
  );
}

export function groupActivitiesByDay(
  activities: readonly CalendarActivityEntry[],
): Map<string, CalendarActivityEntry[]> {
  const map = new Map<string, CalendarActivityEntry[]>();
  for (const activity of activities) {
    const existing = map.get(activity.dateKey);
    if (existing) {
      existing.push(activity);
    } else {
      map.set(activity.dateKey, [activity]);
    }
  }
  return map;
}

export function buildMonthCalendarDays(
  year: number,
  monthIndex: number,
  today = new Date(),
): CalendarDayCell[] {
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstDayOfMonth.getDay(); // 0 = Domingo
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = startWeekday + daysInMonth > 35 ? 42 : 35;
  const todayKey = toLocalDateKey(today);

  const cells: CalendarDayCell[] = [];
  const startDate = new Date(year, monthIndex, 1 - startWeekday);

  for (let i = 0; i < totalCells; i += 1) {
    const current = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + i,
    );
    const dateKey = toLocalDateKey(current);
    cells.push({
      dateKey,
      dayNumber: current.getDate(),
      isCurrentMonth: current.getMonth() === monthIndex && current.getFullYear() === year,
      isToday: dateKey === todayKey,
      date: current,
    });
  }

  return cells;
}

function addDays(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
}

export function computeEngagementStats(
  activities: readonly CalendarActivityEntry[],
  year: number,
  monthIndex: number,
  today = new Date(),
): CalendarEngagementStats {
  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}-`;
  const activitiesInMonth = activities.filter((item) => item.dateKey.startsWith(monthPrefix));
  const activeDayKeysInMonth = new Set(activitiesInMonth.map((item) => item.dateKey));

  const accuracyValues = activitiesInMonth
    .map((item) => item.accuracyPercentage)
    .filter((val): val is number => typeof val === 'number');

  const averageAccuracyInMonth =
    accuracyValues.length > 0
      ? Math.round(accuracyValues.reduce((sum, val) => sum + val, 0) / accuracyValues.length)
      : null;

  const gameCounts = new Map<string, CalendarGameSummary>();
  for (const item of activitiesInMonth) {
    const key = `${item.kind}::${item.title}`;
    const existing = gameCounts.get(key);
    if (existing) {
      existing.sessionsCount += 1;
    } else {
      gameCounts.set(key, {
        title: item.title,
        kind: item.kind,
        sessionsCount: 1,
      });
    }
  }

  const gamesSummaryInMonth = Array.from(gameCounts.values()).sort(
    (a, b) => b.sessionsCount - a.sessionsCount || a.title.localeCompare(b.title, 'pt-BR'),
  );

  // Cálculo de sequências (streaks) considerando todo o histórico retornado
  const allActiveDayKeys = new Set(activities.map((item) => item.dateKey));
  const sortedKeys = Array.from(allActiveDayKeys).sort();

  let longestStreakDays = 0;
  let runningStreak = 0;
  let previousDate: Date | null = null;

  for (const key of sortedKeys) {
    const currentDate = parseLocalDateKey(key);
    if (previousDate) {
      const diffMs =
        Date.UTC(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate()) -
        Date.UTC(previousDate.getFullYear(), previousDate.getMonth(), previousDate.getDate());
      const diffDays = Math.round(diffMs / 86_400_000);
      runningStreak = diffDays === 1 ? runningStreak + 1 : 1;
    } else {
      runningStreak = 1;
    }
    if (runningStreak > longestStreakDays) {
      longestStreakDays = runningStreak;
    }
    previousDate = currentDate;
  }

  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayKey = toLocalDateKey(todayMidnight);
  const yesterdayKey = toLocalDateKey(addDays(todayMidnight, -1));

  let currentStreakDays = 0;
  let cursor: Date | null = allActiveDayKeys.has(todayKey)
    ? todayMidnight
    : allActiveDayKeys.has(yesterdayKey)
      ? addDays(todayMidnight, -1)
      : null;

  while (cursor && allActiveDayKeys.has(toLocalDateKey(cursor))) {
    currentStreakDays += 1;
    cursor = addDays(cursor, -1);
  }

  return {
    activeDaysInMonth: activeDayKeysInMonth.size,
    sessionsInMonth: activitiesInMonth.length,
    currentStreakDays,
    longestStreakDays,
    averageAccuracyInMonth,
    gamesSummaryInMonth,
  };
}
