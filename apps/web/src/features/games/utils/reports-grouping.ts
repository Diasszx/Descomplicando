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

export type DevelopmentTrend = 'evolucao' | 'estavel' | 'regressao';

export interface HitErrorPoint {
  id: string;
  dateLabel: string;
  fullDateLabel: string;
  activityName: string;
  correctCount: number;
  errorCount: number;
  accuracyPercentage: number;
}

export interface CapacityPoint {
  id: string;
  dateLabel: string;
  fullDateLabel: string;
  activityName: string;
  score: number;
  baselineScore: number;
  deltaFromStart: number;
}

export interface AreaProgressItem {
  areaKey: string;
  areaName: string;
  kind: 'jogo' | 'exercicio';
  sessionsCount: number;
  initialScore: number;
  currentScore: number;
  delta: number;
  trend: DevelopmentTrend;
  unitLabel: '%';
}

export interface PatientDevelopmentSummary {
  totalSessions: number;
  totalHits: number;
  totalErrors: number;
  overallAccuracy: number;
  baselineScore: number;
  latestScore: number;
  capacityDelta: number;
  overallTrend: DevelopmentTrend;
  hitErrorPoints: HitErrorPoint[];
  capacityPoints: CapacityPoint[];
  areaProgress: AreaProgressItem[];
}

function classifyTrend(delta: number): DevelopmentTrend {
  if (delta >= 3) return 'evolucao';
  if (delta <= -3) return 'regressao';
  return 'estavel';
}

interface NormalizedSessionRecord {
  id: string;
  kind: 'jogo' | 'exercicio';
  areaKey: string;
  areaName: string;
  startedAt: string;
  correctCount: number;
  errorCount: number;
  score: number;
}

export function buildPatientDevelopmentSummary(
  gameSessions: readonly GameSessionSummary[],
  tmfSessions: readonly VoiceTmfSessionSummary[],
  options: GroupPatientActivitiesOptions = {},
): PatientDevelopmentSummary {
  const { period = 'all', kindFilter = 'all', activityKey = '', now = new Date() } = options;

  const records: NormalizedSessionRecord[] = [];

  if (kindFilter === 'all' || kindFilter === 'jogo') {
    const filteredGames = filterSessionsByPeriod(gameSessions, period, now);
    for (const s of filteredGames) {
      if (activityKey && s.gameSlug !== activityKey) continue;
      records.push({
        id: `game-${s.id}`,
        kind: 'jogo',
        areaKey: s.gameSlug,
        areaName: s.gameName,
        startedAt: s.startedAt,
        correctCount: s.correctCount,
        errorCount: s.errorCount,
        score: Math.round(s.accuracyPercentage),
      });
    }
  }

  if (
    (kindFilter === 'all' || kindFilter === 'exercicio') &&
    (!activityKey || activityKey === 'voice-tmf')
  ) {
    const filteredTmf = filterSessionsByPeriod(tmfSessions, period, now);
    for (const s of filteredTmf) {
      const hits = s.withinRangeCount;
      const errors = s.belowMinCount + s.aboveMaxCount;
      const score = s.attemptsCount > 0 ? Math.round((hits / s.attemptsCount) * 100) : 0;
      records.push({
        id: `tmf-${s.id}`,
        kind: 'exercicio',
        areaKey: 'voice-tmf',
        areaName: 'Área da Voz (TMF)',
        startedAt: s.startedAt,
        correctCount: hits,
        errorCount: errors,
        score,
      });
    }
  }

  records.sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());

  const totalSessions = records.length;
  const totalHits = records.reduce((sum, r) => sum + r.correctCount, 0);
  const totalErrors = records.reduce((sum, r) => sum + r.errorCount, 0);
  const totalJudged = totalHits + totalErrors;
  const overallAccuracy =
    totalJudged > 0
      ? Math.round((totalHits / totalJudged) * 100)
      : totalSessions > 0
        ? Math.round(records.reduce((sum, r) => sum + r.score, 0) / totalSessions)
        : 0;

  const baselineScore = records.length > 0 ? records[0]!.score : 0;
  const latestScore = records.length > 0 ? records[records.length - 1]!.score : 0;
  const capacityDelta = records.length > 1 ? latestScore - baselineScore : 0;
  const overallTrend = classifyTrend(capacityDelta);

  const hitErrorPoints: HitErrorPoint[] = records.map((r) => ({
    id: r.id,
    dateLabel: formatShortDate(r.startedAt),
    fullDateLabel: formatFullDateTime(r.startedAt),
    activityName: r.areaName,
    correctCount: r.correctCount,
    errorCount: r.errorCount,
    accuracyPercentage: r.score,
  }));

  const capacityPoints: CapacityPoint[] = records.map((r) => ({
    id: r.id,
    dateLabel: formatShortDate(r.startedAt),
    fullDateLabel: formatFullDateTime(r.startedAt),
    activityName: r.areaName,
    score: r.score,
    baselineScore,
    deltaFromStart: r.score - baselineScore,
  }));

  const byArea = new Map<string, NormalizedSessionRecord[]>();
  for (const r of records) {
    const list = byArea.get(r.areaKey);
    if (list) {
      list.push(r);
    } else {
      byArea.set(r.areaKey, [r]);
    }
  }

  const areaProgress: AreaProgressItem[] = [];
  for (const [areaKey, list] of byArea.entries()) {
    const first = list[0]!;
    const last = list[list.length - 1]!;
    const delta = list.length > 1 ? last.score - first.score : 0;
    areaProgress.push({
      areaKey,
      areaName: first.areaName,
      kind: first.kind,
      sessionsCount: list.length,
      initialScore: first.score,
      currentScore: last.score,
      delta,
      trend: classifyTrend(delta),
      unitLabel: '%',
    });
  }

  areaProgress.sort((a, b) => b.delta - a.delta || a.areaName.localeCompare(b.areaName, 'pt-BR'));

  return {
    totalSessions,
    totalHits,
    totalErrors,
    overallAccuracy,
    baselineScore,
    latestScore,
    capacityDelta,
    overallTrend,
    hitErrorPoints,
    capacityPoints,
    areaProgress,
  };
}

export interface StandardizedActivityReportItem {
  id: string;
  sessionId: string;
  kind: 'jogo' | 'exercicio';
  kindLabel: 'Jogo' | 'Exercício';
  name: string;
  activityKey: string;
  stageLabel: string;
  startedAt: string;
  dateLabel: string;
  originLabel: string;
  status: GameSessionSummary['status'];
  statusLabel: string;
  hitsCount: number;
  errorsCount: number;
  performancePercentage: number;
  durationLabel: string;
  resultSummaryLabel: string;
}

const REPORT_STATUS_LABELS: Record<GameSessionSummary['status'], string> = {
  IN_PROGRESS: 'Em andamento',
  COMPLETED: 'Concluída',
  ABANDONED: 'Abandonada',
};

const REPORT_ORIGIN_LABELS: Record<GameSessionSummary['origin'], string> = {
  CLINICA_PRESENCIAL: 'Clínica',
  CASA_REMOTO: 'Casa',
  TESTE_PROFISSIONAL_AUTONOMO: 'Teste',
};

export function buildStandardizedReportList(
  gameSessions: readonly GameSessionSummary[],
  tmfSessions: readonly VoiceTmfSessionSummary[],
  options: GroupPatientActivitiesOptions = {},
): StandardizedActivityReportItem[] {
  const { period = 'all', kindFilter = 'all', activityKey = '', now = new Date() } = options;
  const items: StandardizedActivityReportItem[] = [];

  if (kindFilter === 'all' || kindFilter === 'jogo') {
    const filteredGames = filterSessionsByPeriod(gameSessions, period, now);
    for (const s of filteredGames) {
      if (activityKey && s.gameSlug !== activityKey) continue;
      items.push({
        id: `jogo-${s.id}`,
        sessionId: s.id,
        kind: 'jogo',
        kindLabel: 'Jogo',
        name: s.gameName,
        activityKey: s.gameSlug,
        stageLabel: s.levelTitle,
        startedAt: s.startedAt,
        dateLabel: formatFullDateTime(s.startedAt),
        originLabel: REPORT_ORIGIN_LABELS[s.origin],
        status: s.status,
        statusLabel: REPORT_STATUS_LABELS[s.status],
        hitsCount: s.correctCount,
        errorsCount: s.errorCount,
        performancePercentage: Math.round(s.accuracyPercentage),
        durationLabel: `${s.durationSeconds}s`,
        resultSummaryLabel: `${s.correctCount} ${s.correctCount === 1 ? 'acerto' : 'acertos'} • ${s.errorCount} ${s.errorCount === 1 ? 'erro' : 'erros'}`,
      });
    }
  }

  if (
    (kindFilter === 'all' || kindFilter === 'exercicio') &&
    (!activityKey || activityKey === 'voice-tmf')
  ) {
    const filteredTmf = filterSessionsByPeriod(tmfSessions, period, now);
    for (const s of filteredTmf) {
      const hitsCount = s.withinRangeCount;
      const errorsCount = s.belowMinCount + s.aboveMaxCount;
      const performancePercentage =
        s.attemptsCount > 0 ? Math.round((hitsCount / s.attemptsCount) * 100) : 0;
      const avgSec = (s.averageDurationMs / 1000).toFixed(1);
      items.push({
        id: `exercicio-${s.id}`,
        sessionId: s.id,
        kind: 'exercicio',
        kindLabel: 'Exercício',
        name: 'Tempo Máximo de Fonação (TMF)',
        activityKey: 'voice-tmf',
        stageLabel: `Fonema ${s.targetPhoneme}`,
        startedAt: s.startedAt,
        dateLabel: formatFullDateTime(s.startedAt),
        originLabel: REPORT_ORIGIN_LABELS[s.origin],
        status: s.status,
        statusLabel: REPORT_STATUS_LABELS[s.status],
        hitsCount,
        errorsCount,
        performancePercentage,
        durationLabel: `Média ${avgSec}s • meta ${s.minDurationSeconds}s–${s.maxDurationSeconds}s`,
        resultSummaryLabel: `${hitsCount} na meta • ${errorsCount} fora`,
      });
    }
  }

  return items.sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
  );
}
