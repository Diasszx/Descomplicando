import type { GameSessionSummary, VoiceTmfSessionSummary } from '@fono/shared';
import type { GameCardLevelProgress, GameCardProgress } from '@/components/ui/game-card';

export function buildGameCardProgress(
  gameId: string,
  levelsCount: number,
  sessions: readonly GameSessionSummary[],
  label = 'Evolução do paciente',
): GameCardProgress {
  const safeLevelsCount = Math.max(0, Math.floor(levelsCount));
  const gameSessions = sessions.filter((session) => session.gameId === gameId);

  const levels: GameCardLevelProgress[] = [];
  let completedLevels = 0;

  for (let levelNumber = 1; levelNumber <= safeLevelsCount; levelNumber += 1) {
    const levelSessions = gameSessions.filter((session) => session.levelNumber === levelNumber);
    const hasCompleted = levelSessions.some((session) => session.status === 'COMPLETED');
    const hasAnyAttempt = levelSessions.length > 0;

    if (hasCompleted) {
      completedLevels += 1;
    }

    const bestAccuracy =
      levelSessions.length > 0
        ? Math.max(...levelSessions.map((session) => session.accuracyPercentage))
        : undefined;

    levels.push({
      levelNumber,
      label: `N${levelNumber}`,
      status: hasCompleted ? 'completed' : hasAnyAttempt ? 'in_progress' : 'pending',
      ...(bestAccuracy !== undefined ? { bestAccuracy } : {}),
    });
  }

  const percentage =
    safeLevelsCount > 0 ? Math.round((completedLevels / safeLevelsCount) * 100) : 0;

  return {
    label,
    percentage,
    levels,
  };
}

export function buildTmfCardProgress(
  sessions: readonly VoiceTmfSessionSummary[],
  label = 'Evolução do paciente',
): GameCardProgress {
  let totalAttempts = 0;
  let totalWithinRange = 0;

  for (const session of sessions) {
    totalAttempts += session.attemptsCount;
    totalWithinRange += session.withinRangeCount;
  }

  const percentage = totalAttempts > 0 ? Math.round((totalWithinRange / totalAttempts) * 100) : 0;
  const hasCompleted = sessions.some((session) => session.status === 'COMPLETED');
  const hasAnySession = sessions.length > 0;

  const status: GameCardLevelProgress['status'] = hasCompleted
    ? 'completed'
    : hasAnySession
      ? 'in_progress'
      : 'pending';

  return {
    label,
    percentage,
    levels: [
      {
        levelNumber: 1,
        label: 'TMF',
        status,
        ...(totalAttempts > 0 ? { bestAccuracy: percentage } : {}),
      },
    ],
  };
}

export function buildPlaceholderGameProgress(
  levelsCount: number,
  isTmf = false,
): GameCardProgress {
  if (isTmf) {
    return {
      label: 'Evolução do paciente',
      percentage: 0,
      levels: [{ levelNumber: 1, label: 'TMF', status: 'pending' }],
      hint: 'Selecione um paciente para ver a evolução',
    };
  }

  const safeLevelsCount = Math.max(0, Math.floor(levelsCount));
  const levels: GameCardLevelProgress[] = [];
  for (let levelNumber = 1; levelNumber <= safeLevelsCount; levelNumber += 1) {
    levels.push({
      levelNumber,
      label: `N${levelNumber}`,
      status: 'pending',
    });
  }

  return {
    label: 'Evolução do paciente',
    percentage: 0,
    levels,
    hint: 'Selecione um paciente para ver a evolução',
  };
}
