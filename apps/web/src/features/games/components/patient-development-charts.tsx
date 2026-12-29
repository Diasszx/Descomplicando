import * as React from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type {
  AreaProgressItem,
  CapacityPoint,
  DevelopmentTrend,
  HitErrorPoint,
} from '../utils/reports-grouping';

const CHART_WIDTH = 640;
const CHART_HEIGHT = 220;
const PAD_LEFT = 44;
const PAD_RIGHT = 20;
const PAD_TOP = 24;
const PAD_BOTTOM = 38;

const TREND_META: Record<
  DevelopmentTrend,
  {
    label: string;
    badgeClass: string;
    barClass: string;
    Icon: typeof ArrowUpRight;
  }
> = {
  evolucao: {
    label: 'Evolução',
    badgeClass: 'bg-accent text-primary border-primary/30',
    barClass: 'bg-primary',
    Icon: ArrowUpRight,
  },
  estavel: {
    label: 'Estável',
    badgeClass: 'bg-report-gray-subtle text-report-ink border-border',
    barClass: 'bg-report-gray',
    Icon: ArrowRight,
  },
  regressao: {
    label: 'Regressão',
    badgeClass: 'bg-warm-coral-subtle text-warm-coral-subtle-foreground border-warm-coral/40',
    barClass: 'bg-warm-coral-strong',
    Icon: ArrowDownRight,
  },
};

export interface HitsErrorsChartProps {
  points: readonly HitErrorPoint[];
}

export const HitsErrorsChart: React.FC<HitsErrorsChartProps> = ({ points }) => {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);

  if (points.length === 0) {
    return (
      <figure
        aria-label="Gráfico de relação entre acertos e erros"
        className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3"
      >
        <figcaption className="text-sm font-bold text-report-ink">
          Relação: Acertos × Erros
        </figcaption>
        <p className="text-xs text-report-gray py-8 text-center">
          Sem sessões no período para comparar acertos e erros.
        </p>
      </figure>
    );
  }

  const plotWidth = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
  const maxCount = Math.max(
    1,
    ...points.map((p) => Math.max(p.correctCount, p.errorCount)),
  );
  const yMax = Math.ceil(maxCount * 1.15);
  const yTicks = Array.from(new Set([0, Math.round(yMax / 2), yMax]));

  const groupSlotWidth = plotWidth / points.length;
  const barWidth = Math.max(6, Math.min(20, (groupSlotWidth * 0.66) / 2));
  const barGap = 4;
  const labelStep = Math.max(1, Math.ceil(points.length / 7));

  const selectedPoint =
    activeIndex !== null && points[activeIndex]
      ? points[activeIndex]!
      : points[points.length - 1]!;

  return (
    <figure
      aria-label="Gráfico de relação entre acertos e erros"
      className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <figcaption className="text-sm font-bold text-report-ink">
            Relação: Acertos × Erros
          </figcaption>
          <p className="text-[11px] text-report-gray">
            Comparativo por sessão ao longo do período filtrado
          </p>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-semibold text-report-ink">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-primary" aria-hidden="true" />
            Acertos
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-warm-coral-strong" aria-hidden="true" />
            Erros
          </span>
        </div>
      </div>

      <div
        className="rounded-xl border border-border/80 bg-report-gray-subtle/50 px-3 py-1.5 text-[11px] font-medium text-report-ink tabular-nums"
        aria-live="polite"
      >
        <span className="font-bold">{selectedPoint.fullDateLabel}</span> •{' '}
        {selectedPoint.activityName}:{' '}
        <span className="font-bold text-primary">{selectedPoint.correctCount} acertos</span> vs{' '}
        <span className="font-bold text-warm-coral-strong">{selectedPoint.errorCount} erros</span>{' '}
        ({selectedPoint.accuracyPercentage}%)
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="w-full h-auto min-w-[300px]"
          role="img"
          aria-label={`Acertos e erros em ${points.length} ${points.length === 1 ? 'sessão' : 'sessões'}`}
        >
          {yTicks.map((tick) => {
            const y = PAD_TOP + plotHeight - (tick / yMax) * plotHeight;
            return (
              <g key={tick}>
                <line
                  x1={PAD_LEFT}
                  y1={y}
                  x2={PAD_LEFT + plotWidth}
                  y2={y}
                  stroke="hsl(var(--border))"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={PAD_LEFT - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fill="hsl(var(--report-gray))"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {points.map((point, index) => {
            const centerX = PAD_LEFT + groupSlotWidth * index + groupSlotWidth / 2;
            const correctHeight = (point.correctCount / yMax) * plotHeight;
            const errorHeight = (point.errorCount / yMax) * plotHeight;
            const correctY = PAD_TOP + plotHeight - correctHeight;
            const errorY = PAD_TOP + plotHeight - errorHeight;
            const showLabel =
              index === 0 || index === points.length - 1 || index % labelStep === 0;
            const isActive =
              activeIndex === index || (activeIndex === null && index === points.length - 1);

            return (
              <g
                key={point.id}
                tabIndex={0}
                role="button"
                aria-label={`${point.fullDateLabel}: ${point.correctCount} acertos e ${point.errorCount} erros`}
                onMouseEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
                onClick={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
                className="cursor-pointer focus:outline-none"
              >
                {isActive && (
                  <rect
                    x={centerX - barWidth - barGap / 2 - 4}
                    y={PAD_TOP}
                    width={barWidth * 2 + barGap + 8}
                    height={plotHeight}
                    rx="6"
                    fill="hsl(var(--report-gray-subtle) / 0.65)"
                  />
                )}
                <rect
                  x={centerX - barWidth - barGap / 2}
                  y={correctY}
                  width={barWidth}
                  height={Math.max(2, correctHeight)}
                  rx="4"
                  fill="hsl(var(--primary))"
                />
                <rect
                  x={centerX + barGap / 2}
                  y={errorY}
                  width={barWidth}
                  height={Math.max(2, errorHeight)}
                  rx="4"
                  fill="hsl(var(--warm-coral-strong))"
                />
                {showLabel && (
                  <text
                    x={centerX}
                    y={CHART_HEIGHT - 12}
                    textAnchor="middle"
                    fontSize="10"
                    fill="hsl(var(--report-gray))"
                  >
                    {point.dateLabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </figure>
  );
};

export interface CapacityImprovementChartProps {
  points: readonly CapacityPoint[];
  baselineScore: number;
  latestScore: number;
  delta: number;
  trend: DevelopmentTrend;
}

export const CapacityImprovementChart: React.FC<CapacityImprovementChartProps> = ({
  points,
  baselineScore,
  latestScore,
  delta,
  trend,
}) => {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);
  const gradientId = React.useId().replace(/:/g, '');
  const meta = TREND_META[trend];
  const TrendIcon = meta.Icon;

  if (points.length === 0) {
    return (
      <figure
        aria-label="Gráfico de melhora na capacidade do paciente"
        className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3"
      >
        <figcaption className="text-sm font-bold text-report-ink">
          Melhora na Capacidade do Paciente
        </figcaption>
        <p className="text-xs text-report-gray py-8 text-center">
          Sem sessões no período para calcular a curva de capacidade.
        </p>
      </figure>
    );
  }

  const plotWidth = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;
  const toY = (val: number) => PAD_TOP + plotHeight - (Math.max(0, Math.min(100, val)) / 100) * plotHeight;
  const toX = (index: number) =>
    points.length === 1
      ? PAD_LEFT + plotWidth / 2
      : PAD_LEFT + (index / (points.length - 1)) * plotWidth;

  const coords = points.map((point, index) => ({
    point,
    x: toX(index),
    y: toY(point.score),
  }));

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1]!.x.toFixed(1)} ${(PAD_TOP + plotHeight).toFixed(1)} L ${coords[0]!.x.toFixed(1)} ${(PAD_TOP + plotHeight).toFixed(1)} Z`
      : '';

  const baselineY = toY(baselineScore);
  const labelStep = Math.max(1, Math.ceil(coords.length / 7));

  const selectedPoint =
    activeIndex !== null && coords[activeIndex]
      ? coords[activeIndex]!.point
      : coords[coords.length - 1]!.point;

  const deltaLabel = delta > 0 ? `+${delta}%` : `${delta}%`;

  return (
    <figure
      aria-label="Gráfico de melhora na capacidade do paciente"
      className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <figcaption className="text-sm font-bold text-report-ink">
            Melhora na Capacidade do Paciente
          </figcaption>
          <p className="text-[11px] text-report-gray">
            Linha de base inicial: {baselineScore}% → Atual: {latestScore}%
          </p>
        </div>

        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tabular-nums',
            meta.badgeClass,
          )}
        >
          <TrendIcon className="h-3.5 w-3.5" aria-hidden="true" />
          {meta.label} ({deltaLabel})
        </span>
      </div>

      <div
        className="rounded-xl border border-border/80 bg-report-gray-subtle/50 px-3 py-1.5 text-[11px] font-medium text-report-ink tabular-nums"
        aria-live="polite"
      >
        <span className="font-bold">{selectedPoint.fullDateLabel}</span> •{' '}
        {selectedPoint.activityName}: <span className="font-bold">{selectedPoint.score}%</span>{' '}
        (variação inicial:{' '}
        <span
          className={cn(
            'font-bold',
            selectedPoint.deltaFromStart >= 0 ? 'text-primary' : 'text-warm-coral-strong',
          )}
        >
          {selectedPoint.deltaFromStart > 0
            ? `+${selectedPoint.deltaFromStart}%`
            : `${selectedPoint.deltaFromStart}%`}
        </span>
        )
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="w-full h-auto min-w-[300px]"
          role="img"
          aria-label={`Capacidade de ${baselineScore}% para ${latestScore}%`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={
                  trend === 'regressao'
                    ? 'hsl(var(--warm-coral))'
                    : 'hsl(var(--brand-light))'
                }
                stopOpacity="0.28"
              />
              <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0, 25, 50, 75, 100].map((tick) => {
            const y = toY(tick);
            return (
              <g key={tick}>
                <line
                  x1={PAD_LEFT}
                  y1={y}
                  x2={PAD_LEFT + plotWidth}
                  y2={y}
                  stroke="hsl(var(--border))"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={PAD_LEFT - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fill="hsl(var(--report-gray))"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* Linha de referência inicial em grafite/cinza */}
          <line
            x1={PAD_LEFT}
            y1={baselineY}
            x2={PAD_LEFT + plotWidth}
            y2={baselineY}
            stroke="hsl(var(--report-ink) / 0.45)"
            strokeDasharray="5 4"
            strokeWidth="1.5"
          />
          <text
            x={PAD_LEFT + plotWidth - 4}
            y={Math.max(PAD_TOP + 10, baselineY - 5)}
            textAnchor="end"
            fontSize="10"
            fontWeight="600"
            fill="hsl(var(--report-ink))"
          >
            Início ({baselineScore}%)
          </text>

          {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

          {coords.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke={
                trend === 'regressao'
                  ? 'hsl(var(--warm-coral-strong))'
                  : 'hsl(var(--primary))'
              }
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {coords.map((coord, index) => {
            const showLabel =
              index === 0 || index === coords.length - 1 || index % labelStep === 0;
            const isActive =
              activeIndex === index || (activeIndex === null && index === coords.length - 1);
            return (
              <g
                key={coord.point.id}
                tabIndex={0}
                role="button"
                aria-label={`${coord.point.fullDateLabel}: ${coord.point.score}%`}
                onMouseEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
                onClick={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
                className="cursor-pointer focus:outline-none"
              >
                <circle cx={coord.x} cy={coord.y} r="12" fill="transparent" />
                <circle
                  cx={coord.x}
                  cy={coord.y}
                  r={isActive ? 6 : 4}
                  fill={
                    coord.point.deltaFromStart < 0
                      ? 'hsl(var(--warm-coral-strong))'
                      : 'hsl(var(--primary))'
                  }
                  stroke="hsl(var(--card))"
                  strokeWidth="2"
                />
                {showLabel && (
                  <text
                    x={coord.x}
                    y={CHART_HEIGHT - 12}
                    textAnchor="middle"
                    fontSize="10"
                    fill="hsl(var(--report-gray))"
                  >
                    {coord.point.dateLabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </figure>
  );
};

export interface AreaTrendChartProps {
  areas: readonly AreaProgressItem[];
}

export const AreaTrendChart: React.FC<AreaTrendChartProps> = ({ areas }) => {
  return (
    <figure
      aria-label="Evolução ou regressão por área"
      className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <figcaption className="text-sm font-bold text-report-ink">
            Evolução ou Regressão por Área
          </figcaption>
          <p className="text-[11px] text-report-gray">
            Comparativo entre a primeira sessão (cinza) e a mais recente em cada jogo ou exercício
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-report-ink">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-report-gray" aria-hidden="true" />
            Início
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-primary" aria-hidden="true" />
            Evolução
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-warm-coral-strong" aria-hidden="true" />
            Regressão
          </span>
        </div>
      </div>

      {areas.length === 0 ? (
        <p className="text-xs text-report-gray py-6 text-center">
          Sem áreas avaliadas no período selecionado.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {areas.map((area) => {
            const meta = TREND_META[area.trend];
            const TrendIcon = meta.Icon;
            const deltaText = area.delta > 0 ? `+${area.delta}%` : `${area.delta}%`;

            return (
              <div
                key={area.areaKey}
                className="rounded-xl border border-border/80 bg-background p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-report-ink truncate">{area.areaName}</h4>
                    <p className="text-[11px] text-report-gray">
                      {area.sessionsCount} {area.sessionsCount === 1 ? 'sessão' : 'sessões'} •{' '}
                      {area.kind === 'exercicio' ? 'Área da Voz' : 'Jogo Terapêutico'}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold tabular-nums',
                      meta.badgeClass,
                    )}
                  >
                    <TrendIcon className="h-3 w-3" aria-hidden="true" />
                    {meta.label} ({deltaText})
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-medium text-report-gray">
                      <span>Inicial</span>
                      <span className="tabular-nums font-semibold text-report-ink">
                        {area.initialScore}
                        {area.unitLabel}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-report-gray-subtle overflow-hidden">
                      <div
                        className="h-full rounded-full bg-report-gray transition-all duration-300"
                        style={{ width: `${Math.max(2, area.initialScore)}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-medium text-report-gray">
                      <span>Atual</span>
                      <span className="tabular-nums font-bold text-report-ink">
                        {area.currentScore}
                        {area.unitLabel}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-report-gray-subtle overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-300',
                          meta.barClass,
                        )}
                        style={{ width: `${Math.max(2, area.currentScore)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </figure>
  );
};
