import * as React from 'react';
import {
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Clock,
  Gamepad2,
  Mic,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import type { PatientSummary } from '@fono/shared';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { formatPatientAgeLabel, formatPatientLastLogin } from '@/features/patients/types';
import { useVoiceTmfHistory, useVoiceTmfSessionDetail } from '@/features/voice-tmf/hooks/use-voice-tmf';
import { TmfEvaluationSummary } from '@/features/voice-tmf/components/tmf-evaluation-summary';
import { formatDurationSecondsLabel } from '@/features/voice-tmf/hooks/use-audio-recorder';
import { useGameHistory } from '../hooks/use-game-history';
import {
  groupPatientActivities,
  type ReportKindFilter,
  type ReportPeriodFilter,
  type TmfEvolutionGroup,
} from '../utils/reports-grouping';
import { EvolutionLineChart } from './evolution-line-chart';
import { SessionHistoryList } from './session-history-list';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return (parts[0] ?? 'P').slice(0, 2).toUpperCase();
  return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
}

function formatDateTimePtBr(iso: string): string {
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

function TmfGroupSessionsList({ group }: { group: TmfEvolutionGroup }) {
  const [expandedSessionId, setExpandedSessionId] = React.useState<string | null>(null);
  const detailQuery = useVoiceTmfSessionDetail(expandedSessionId);

  return (
    <div className="space-y-2.5">
      {group.sessions.map((session) => {
        const isExpanded = expandedSessionId === session.id;
        return (
          <div
            key={session.id}
            className="rounded-xl border border-border bg-background overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setExpandedSessionId(isExpanded ? null : session.id)}
              aria-expanded={isExpanded}
              className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-accent/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-patient-dark text-patient-dark-foreground text-sm font-extrabold">
                  {session.targetPhoneme}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-foreground">
                    Fonema {session.targetPhoneme} • Média{' '}
                    {formatDurationSecondsLabel(session.averageDurationMs)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatDateTimePtBr(session.startedAt)} • Faixa: {session.minDurationSeconds}s–
                    {session.maxDurationSeconds}s
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-bold">
                <span className="rounded-full bg-warm-amber-subtle border border-warm-amber/35 px-2 py-0.5 text-warm-amber-subtle-foreground tabular-nums">
                  -{session.belowMinCount}
                </span>
                <span className="rounded-full bg-status-easy/15 px-2 py-0.5 text-status-easy tabular-nums">
                  ={session.withinRangeCount}
                </span>
                <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-destructive tabular-nums">
                  +{session.aboveMaxCount}
                </span>
                {isExpanded ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                )}
              </div>
            </button>

            {isExpanded && (
              <div className="border-t border-border p-4 bg-card">
                {detailQuery.isLoading || !detailQuery.data ? (
                  <Skeleton className="h-36 w-full rounded-xl" />
                ) : (
                  <TmfEvaluationSummary summary={detailQuery.data} canReconfigure={false} />
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export interface PatientReportExpandedContentProps {
  patientId?: string | undefined;
  period: ReportPeriodFilter;
  kindFilter: ReportKindFilter;
  activityKey: string;
}

export const PatientReportExpandedContent: React.FC<PatientReportExpandedContentProps> = ({
  patientId,
  period,
  kindFilter,
  activityKey,
}) => {
  const gameHistoryQuery = useGameHistory(patientId, 50, true);
  const tmfHistoryQuery = useVoiceTmfHistory(patientId, 50, true);

  const groups = React.useMemo(
    () =>
      groupPatientActivities(
        gameHistoryQuery.data?.items ?? [],
        tmfHistoryQuery.data?.items ?? [],
        { period, kindFilter, activityKey },
      ),
    [gameHistoryQuery.data?.items, tmfHistoryQuery.data?.items, period, kindFilter, activityKey],
  );

  if (gameHistoryQuery.isLoading || tmfHistoryQuery.isLoading) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
      </div>
    );
  }

  if (gameHistoryQuery.isError && tmfHistoryQuery.isError) {
    return (
      <Alert variant="destructive">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">
            Não foi possível carregar os resultados e gráficos deste paciente.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              void gameHistoryQuery.refetch();
              void tmfHistoryQuery.refetch();
            }}
          >
            <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Tentar novamente
          </Button>
        </div>
      </Alert>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="rounded-xl border border-border/70 bg-background p-6 text-center space-y-1">
        <TrendingUp className="mx-auto h-6 w-6 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm font-bold text-foreground">
          Nenhum resultado registrado para os filtros atuais
        </p>
        <p className="text-xs text-muted-foreground">
          Tente ampliar o período ou limpar o filtro de tipo/atividade para visualizar o histórico.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <article
          key={group.key}
          className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <Badge variant={group.kind === 'exercicio' ? 'coral' : 'default'}>
                {group.kind === 'exercicio' ? (
                  <>
                    <Mic className="mr-1 h-3 w-3" aria-hidden="true" />
                    Exercício
                  </>
                ) : (
                  <>
                    <Gamepad2 className="mr-1 h-3 w-3" aria-hidden="true" />
                    Jogo
                  </>
                )}
              </Badge>
              <h4 className="text-base font-extrabold text-foreground truncate">{group.title}</h4>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-warm-peach border border-warm-peach-border px-2.5 py-0.5 text-warm-peach-foreground tabular-nums">
                {group.totalSessions} {group.totalSessions === 1 ? 'sessão' : 'sessões'}
              </span>

              {group.kind === 'jogo' ? (
                <>
                  <span className="rounded-full bg-accent border border-border/70 px-2.5 py-0.5 text-accent-foreground tabular-nums">
                    Média: {group.averageAccuracy}%
                  </span>
                  <span className="rounded-full bg-status-easy/15 border border-status-easy/30 px-2.5 py-0.5 text-status-easy tabular-nums">
                    Melhor: {group.bestAccuracy}%
                  </span>
                </>
              ) : (
                <>
                  <span className="rounded-full bg-warm-amber-subtle border border-warm-amber/40 px-2.5 py-0.5 text-warm-amber-subtle-foreground tabular-nums">
                    Média: {group.averageDurationSeconds.toFixed(1)}s
                  </span>
                  <span className="rounded-full bg-status-easy/15 border border-status-easy/30 px-2.5 py-0.5 text-status-easy tabular-nums">
                    Na meta: {group.withinRangeRate}%
                  </span>
                </>
              )}
            </div>
          </div>

          <EvolutionLineChart
            title={
              group.kind === 'jogo'
                ? `Evolução de acerto — ${group.title}`
                : `Evolução de sustentação vocal — ${group.title}`
            }
            points={group.chartPoints}
            unit={group.kind === 'jogo' ? '%' : 's'}
            tone={group.kind === 'exercicio' ? 'coral' : 'primary'}
            targetBand={group.kind === 'exercicio' ? group.targetBand : null}
          />

          {group.kind === 'jogo' ? (
            <SessionHistoryList sessions={group.sessions} />
          ) : (
            <TmfGroupSessionsList group={group} />
          )}
        </article>
      ))}
    </div>
  );
};

export interface PatientReportRowProps {
  patient: PatientSummary;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onOpenCalendar: () => void;
  period: ReportPeriodFilter;
  kindFilter: ReportKindFilter;
  activityKey: string;
}

export const PatientReportRow: React.FC<PatientReportRowProps> = ({
  patient,
  isExpanded,
  onToggleExpand,
  onOpenCalendar,
  period,
  kindFilter,
  activityKey,
}) => {
  const showTmfBadge = kindFilter !== 'jogo';

  return (
    <section
      aria-label={`Relatório de ${patient.name}`}
      className={cn(
        'rounded-2xl border bg-card shadow-xs overflow-hidden transition-colors',
        isExpanded ? 'border-primary/50 ring-1 ring-primary/20' : 'border-border',
      )}
    >
      {/* Cabeçalho da linha do paciente */}
      <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-patient-dark text-patient-dark-foreground text-sm font-extrabold ring-2 ring-warm-amber/40">
            <span aria-hidden="true">{getInitials(patient.name)}</span>
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="text-sm sm:text-base font-extrabold text-foreground truncate">
                {patient.name}
              </h3>
              <span className="text-xs font-medium text-muted-foreground">
                {formatPatientAgeLabel(patient.birthDate)} • {patient.ageGroup}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {formatPatientLastLogin(patient.lastLoginAt)}
              </span>
            </div>

            {/* Tags dos jogos e exercícios */}
            <div className="flex flex-wrap items-center gap-1.5" aria-label="Jogos e exercícios do paciente">
              {patient.releasedGames.length > 0 ? (
                patient.releasedGames.map((game) => (
                  <span
                    key={game.id}
                    className="inline-flex items-center gap-1 rounded-full bg-warm-peach border border-warm-peach-border px-2.5 py-0.5 text-[11px] font-semibold text-warm-peach-foreground"
                  >
                    <Gamepad2 className="h-3 w-3 text-primary" aria-hidden="true" />
                    {game.name}
                  </span>
                ))
              ) : (
                <span className="text-[11px] text-muted-foreground">
                  Nenhum jogo liberado no plano
                </span>
              )}
              {showTmfBadge && (
                <span className="inline-flex items-center gap-1 rounded-full bg-warm-coral-subtle border border-warm-peach-border px-2.5 py-0.5 text-[11px] font-semibold text-warm-coral-subtle-foreground">
                  <Mic className="h-3 w-3 text-warm-coral-strong" aria-hidden="true" />
                  TMF (Voz)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Ações da linha */}
        <div className="flex items-center gap-2 shrink-0 self-end lg:self-center">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenCalendar}
            aria-label={`Ver calendário de ${patient.name}`}
            title="Abrir calendário do paciente"
            className="rounded-xl"
          >
            <CalendarDays className="mr-1.5 h-4 w-4 text-warm-amber" aria-hidden="true" />
            <span>Calendário</span>
          </Button>

          <Button
            type="button"
            variant={isExpanded ? 'default' : 'outline'}
            size="sm"
            aria-expanded={isExpanded}
            onClick={onToggleExpand}
            className="rounded-xl"
          >
            <span>{isExpanded ? 'Recolher' : 'Expandir'}</span>
            {isExpanded ? (
              <ChevronUp className="ml-1.5 h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="ml-1.5 h-4 w-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      {/* Conteúdo expandido agrupado por jogo/exercício com gráfico */}
      {isExpanded && (
        <div className="border-t border-border bg-background/60 p-4 sm:p-5">
          <PatientReportExpandedContent
            patientId={patient.id}
            period={period}
            kindFilter={kindFilter}
            activityKey={activityKey}
          />
        </div>
      )}
    </section>
  );
};
