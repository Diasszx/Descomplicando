import type { GameSessionSummary, VoiceTmfSessionSummary } from '@fono/shared';

export type ReportPeriodFilter = 'all' | '7' | '30' | '90';
export type ReportKindFilter = 'all' | 'jogo' | 'exercicio';

export interface EvolutionChartPoint {
  id: string;
  dateLabel: string;
  fullDateLabel: string;
  value: number;
  tooltipDetail: string;
}

export interface ActivityEvolutionGroupBase {
  key: string;
  kind: 'jogo' | 'exercicio';
  title: string;
  totalSessions: number;
  chartPoints: EvolutionChartPoint[];
}

export interface GameEvolutionGroup extends ActivityEvolutionGroupBase {
  kind: 'jogo';
  gameSlug: string;
  averageAccuracy: number;
  bestAccuracy: number;
  sessions: GameSessionSummary[];
}

export interface TmfEvolutionGroup extends ActivityEvolutionGroupBase {
  kind: 'exercicio';
  averageDurationSeconds: number;
  withinRangeRate: number;
  targetBand: { min: number; max: number } | null;
  sessions: VoiceTmfSessionSummary[];
}

export type ActivityEvolutionGroup = GameEvolutionGroup | TmfEvolutionGroup;

export interface GroupPatientActivitiesOptions {
  period?: ReportPeriodFilter;
  kindFilter?: ReportKindFilter;
  activityKey?: string;
  now?: Date;
}

function formatShortDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  }).format(parsed);
}

function formatFullDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

export function filterSessionsByPeriod<T extends { startedAt: string }>(
  items: readonly T[],
  period: ReportPeriodFilter,
  now = new Date(),
): T[] {
  if (period === 'all') {
    return [...items];
  }
  const days = Number(period);
  const cutoffMs = now.getTime() - days * 86_400_000;
  return items.filter((item) => {
    const startedMs = new Date(item.startedAt).getTime();
    return !Number.isNaN(startedMs) && startedMs >= cutoffMs;
  });
}

export function groupPatientActivities(
  gameSessions: readonly GameSessionSummary[],
  tmfSessions: readonly VoiceTmfSessionSummary[],
  options: GroupPatientActivitiesOptions = {},
): ActivityEvolutionGroup[] {
  const { period = 'all', kindFilter = 'all', activityKey = '', now = new Date() } = options;
  const groups: ActivityEvolutionGroup[] = [];

  if (kindFilter === 'all' || kindFilter === 'jogo') {
    const filteredGames = filterSessionsByPeriod(gameSessions, period, now);
    const bySlug = new Map<string, GameSessionSummary[]>();

    for (const session of filteredGames) {
      if (activityKey && session.gameSlug !== activityKey) {
        continue;
      }
      const existing = bySlug.get(session.gameSlug);
      if (existing) {
        existing.push(session);
      } else {
        bySlug.set(session.gameSlug, [session]);
      }
    }

    for (const [slug, sessions] of bySlug.entries()) {
      const sortedDesc = [...sessions].sort(
        (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
      );
      const sortedAsc = [...sortedDesc].reverse();

      const averageAccuracy =
        sortedDesc.length > 0
          ? Math.round(
              sortedDesc.reduce((sum, s) => sum + s.accuracyPercentage, 0) / sortedDesc.length,
            )
          : 0;
      const bestAccuracy =
        sortedDesc.length > 0
          ? Math.round(Math.max(...sortedDesc.map((s) => s.accuracyPercentage)))
          : 0;

      const chartPoints: EvolutionChartPoint[] = sortedAsc.map((s) => ({
        id: s.id,
        dateLabel: formatShortDate(s.startedAt),
        fullDateLabel: formatFullDateTime(s.startedAt),
        value: Math.round(s.accuracyPercentage),
        tooltipDetail: `${s.levelTitle} • ${s.correctCount} acertos / ${s.errorCount} erros (${Math.round(s.accuracyPercentage)}%)`,
      }));

      groups.push({
        key: slug,
        kind: 'jogo',
        gameSlug: slug,
        title: sortedDesc[0]?.gameName ?? slug,
        totalSessions: sortedDesc.length,
        averageAccuracy,
        bestAccuracy,
        chartPoints,
        sessions: sortedDesc,
      });
    }
  }

  if (
    (kindFilter === 'all' || kindFilter === 'exercicio') &&
    (!activityKey || activityKey === 'voice-tmf')
  ) {
    const filteredTmf = filterSessionsByPeriod(tmfSessions, period, now);
    if (filteredTmf.length > 0) {
      const sortedDesc = [...filteredTmf].sort(
        (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
      );
      const sortedAsc = [...sortedDesc].reverse();

      const totalAttempts = sortedDesc.reduce((sum, s) => sum + s.attemptsCount, 0);
      const totalWithinRange = sortedDesc.reduce((sum, s) => sum + s.withinRangeCount, 0);
      const withinRangeRate =
        totalAttempts > 0 ? Math.round((totalWithinRange / totalAttempts) * 100) : 0;

      const averageDurationSeconds = Number(
        (
          sortedDesc.reduce((sum, s) => sum + s.averageDurationMs / 1000, 0) / sortedDesc.length
        ).toFixed(1),
      );

      const latestSession = sortedDesc[0];
      const targetBand = latestSession
        ? {
            min: latestSession.minDurationSeconds,
            max: latestSession.maxDurationSeconds,
          }
        : null;

      const chartPoints: EvolutionChartPoint[] = sortedAsc.map((s) => {
        const avgSec = Number((s.averageDurationMs / 1000).toFixed(1));
        return {
          id: s.id,
          dateLabel: formatShortDate(s.startedAt),
          fullDateLabel: formatFullDateTime(s.startedAt),
          value: avgSec,
          tooltipDetail: `Fonema ${s.targetPhoneme} • Média ${avgSec.toFixed(1)}s (faixa ${s.minDurationSeconds}s–${s.maxDurationSeconds}s)`,
        };
      });

      groups.push({
        key: 'voice-tmf',
        kind: 'exercicio',
        title: 'Tempo Máximo de Fonação (TMF)',
        totalSessions: sortedDesc.length,
        averageDurationSeconds,
        withinRangeRate,
        targetBand,
        chartPoints,
        sessions: sortedDesc,
      });
    }
  }

  return groups;
}
