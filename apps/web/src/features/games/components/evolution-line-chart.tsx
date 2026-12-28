import * as React from 'react';
import { cn } from '@/lib/utils';
import type { EvolutionChartPoint } from '../utils/reports-grouping';

export interface EvolutionLineChartProps {
  title: string;
  points: readonly EvolutionChartPoint[];
  unit: '%' | 's';
  tone?: 'primary' | 'coral';
  targetBand?: { min: number; max: number } | null | undefined;
  ariaLabel?: string;
}

const CHART_WIDTH = 640;
const CHART_HEIGHT = 210;
const PAD_LEFT = 46;
const PAD_RIGHT = 20;
const PAD_TOP = 20;
const PAD_BOTTOM = 36;

export const EvolutionLineChart: React.FC<EvolutionLineChartProps> = ({
  title,
  points,
  unit,
  tone = 'primary',
  targetBand,
  ariaLabel,
}) => {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);
  const gradientId = React.useId().replace(/:/g, '');

  if (points.length === 0) {
    return (
      <div className="rounded-xl border border-border/70 bg-background/60 p-6 text-center text-xs text-muted-foreground">
        Nenhuma sessão suficiente para gerar o gráfico de evolução.
      </div>
    );
  }

  const plotWidth = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

  let minY = 0;
  let maxY = 100;

  if (unit === 's') {
    const values = points.map((p) => p.value);
    if (targetBand) {
      values.push(targetBand.min, targetBand.max);
    }
    const maxVal = Math.max(...values, 10);
    minY = 0;
    maxY = Math.ceil(maxVal * 1.15);
  }

  const rangeY = Math.max(1, maxY - minY);
  const toY = (val: number) => PAD_TOP + plotHeight - ((val - minY) / rangeY) * plotHeight;
  const toX = (index: number) =>
    points.length === 1
      ? PAD_LEFT + plotWidth / 2
      : PAD_LEFT + (index / (points.length - 1)) * plotWidth;

  const coords = points.map((point, index) => ({
    point,
    x: toX(index),
    y: toY(Math.max(minY, Math.min(maxY, point.value))),
  }));

  const linePath = coords
    .map((coord, index) => `${index === 0 ? 'M' : 'L'} ${coord.x.toFixed(1)} ${coord.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1]!.x.toFixed(1)} ${(PAD_TOP + plotHeight).toFixed(1)} L ${coords[0]!.x.toFixed(1)} ${(PAD_TOP + plotHeight).toFixed(1)} Z`
      : '';

  const yTicks = unit === '%' ? [0, 25, 50, 75, 100] : [0, Math.round(maxY / 3), Math.round((maxY * 2) / 3), maxY];
  const uniqueYTicks = Array.from(new Set(yTicks));

  const strokeColor =
    tone === 'coral' ? 'hsl(var(--warm-coral-strong))' : 'hsl(var(--primary))';
  const dotFillColor =
    tone === 'coral' ? 'hsl(var(--warm-coral))' : 'hsl(var(--primary))';
  const areaStopColor =
    tone === 'coral' ? 'hsl(var(--warm-coral))' : 'hsl(var(--highlight))';

  const selectedPoint =
    activeIndex !== null && coords[activeIndex]
      ? coords[activeIndex]!.point
      : coords[coords.length - 1]!.point;

  // Evitar rótulos sobrepostos no eixo X quando há muitos pontos
  const maxXLabels = 7;
  const labelStep = Math.max(1, Math.ceil(coords.length / maxXLabels));

  return (
    <figure
      className="rounded-xl border border-border/80 bg-background/60 p-4 space-y-2.5"
      aria-label={ariaLabel ?? `Gráfico de evolução: ${title}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <figcaption className="text-xs font-bold text-foreground">{title}</figcaption>
        <div
          className={cn(
            'rounded-lg border px-2.5 py-1 text-[11px] font-medium tabular-nums',
            tone === 'coral'
              ? 'border-warm-peach-border bg-warm-peach text-warm-peach-foreground'
              : 'border-border bg-card text-foreground',
          )}
          aria-live="polite"
        >
          <span className="font-bold">{selectedPoint.fullDateLabel}:</span>{' '}
          {selectedPoint.tooltipDetail}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="w-full h-auto min-w-[300px]"
          role="img"
          aria-label={`Evolução de ${title} com ${points.length} ${points.length === 1 ? 'sessão' : 'sessões'}`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={areaStopColor} stopOpacity="0.28" />
              <stop offset="100%" stopColor={areaStopColor} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Faixa alvo (para TMF) */}
          {targetBand && unit === 's' && (
            <g>
              <rect
                x={PAD_LEFT}
                y={toY(Math.min(maxY, targetBand.max))}
                width={plotWidth}
                height={Math.max(
                  2,
                  toY(Math.max(minY, targetBand.min)) - toY(Math.min(maxY, targetBand.max)),
                )}
                fill="hsl(var(--status-easy) / 0.14)"
                stroke="hsl(var(--status-easy) / 0.45)"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text
                x={PAD_LEFT + plotWidth - 6}
                y={Math.max(PAD_TOP + 10, toY(Math.min(maxY, targetBand.max)) + 12)}
                textAnchor="end"
                fontSize="10"
                fontWeight="600"
                fill="hsl(var(--status-easy))"
              >
                Meta: {targetBand.min}s–{targetBand.max}s
              </text>
            </g>
          )}

          {/* Linhas de grade horizontais e rótulos Y */}
          {uniqueYTicks.map((tick) => {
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
                  fill="hsl(var(--muted-foreground))"
                >
                  {tick}
                  {unit}
                </text>
              </g>
            );
          })}

          {/* Área preenchida */}
          {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

          {/* Linha principal */}
          {coords.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Rótulos do eixo X */}
          {coords.map((coord, index) => {
            const showLabel =
              index === 0 || index === coords.length - 1 || index % labelStep === 0;
            if (!showLabel) return null;
            return (
              <text
                key={`label-${coord.point.id}`}
                x={coord.x}
                y={CHART_HEIGHT - 12}
                textAnchor="middle"
                fontSize="10"
                fill="hsl(var(--muted-foreground))"
              >
                {coord.point.dateLabel}
              </text>
            );
          })}

          {/* Pontos interativos */}
          {coords.map((coord, index) => {
            const isActive =
              activeIndex === index || (activeIndex === null && index === coords.length - 1);
            return (
              <g
                key={coord.point.id}
                tabIndex={0}
                role="button"
                aria-label={`${coord.point.fullDateLabel}: ${coord.point.tooltipDetail}`}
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
                  fill={dotFillColor}
                  stroke="hsl(var(--card))"
                  strokeWidth="2"
                />
                {isActive && (
                  <text
                    x={coord.x}
                    y={Math.max(PAD_TOP + 2, coord.y - 11)}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="hsl(var(--foreground))"
                  >
                    {unit === '%' ? `${coord.point.value}%` : `${coord.point.value.toFixed(1)}s`}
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
