import type { GameSessionSummary, VoiceTmfSessionSummary } from '@fono/shared';
import type { GameCardLevelProgress, GameCardProgress } from '@/components/ui/game-card';

function clampPercentage(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function buildGameCardProgress(
  gameId: string,
  levelsCount: number,
  sessions: readonly GameSessionSummary[],
  label = 'Última tentativa por nível',
): GameCardProgress {
  const safeLevelsCount = Math.max(0, Math.floor(levelsCount));
  const gameSessions = sessions.filter((session) => session.gameId === gameId);

  const levels: GameCardLevelProgress[] = [];

  for (let levelNumber = 1; levelNumber <= safeLevelsCount; levelNumber += 1) {
    const levelSessions = gameSessions
      .filter((session) => session.levelNumber === levelNumber)
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

    const latestSession = levelSessions[0];
    const percentage = latestSession ? clampPercentage(latestSession.accuracyPercentage) : 0;
    const status: GameCardLevelProgress['status'] =
      latestSession?.status === 'COMPLETED'
        ? 'completed'
        : latestSession
          ? 'in_progress'
          : 'pending';

    levels.push({
      levelNumber,
      label: `Nível ${levelNumber}`,
      status,
      percentage,
    });
  }

  return {
    label,
    levels,
  };
}

export function buildTmfCardProgress(
  sessions: readonly VoiceTmfSessionSummary[],
  label = 'Última tentativa',
): GameCardProgress {
  const sorted = [...sessions].sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
  );
  const latestSession = sorted[0];
  const percentage =
    latestSession && latestSession.attemptsCount > 0
      ? clampPercentage((latestSession.withinRangeCount / latestSession.attemptsCount) * 100)
      : 0;

  const status: GameCardLevelProgress['status'] =
    latestSession?.status === 'COMPLETED'
      ? 'completed'
      : latestSession
        ? 'in_progress'
        : 'pending';

  return {
    label,
    levels: [
      {
        levelNumber: 1,
        label: 'Última avaliação',
        status,
        percentage,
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
      label: 'Última tentativa',
      levels: [{ levelNumber: 1, label: 'Última avaliação', status: 'pending', percentage: 0 }],
      hint: 'Selecione um paciente para ver a evolução',
    };
  }

  const safeLevelsCount = Math.max(0, Math.floor(levelsCount));
  const levels: GameCardLevelProgress[] = [];
  for (let levelNumber = 1; levelNumber <= safeLevelsCount; levelNumber += 1) {
    levels.push({
      levelNumber,
      label: `Nível ${levelNumber}`,
      status: 'pending',
      percentage: 0,
    });
  }

  return {
    label: 'Última tentativa por nível',
    levels,
    hint: 'Selecione um paciente para ver a evolução',
  };
}
