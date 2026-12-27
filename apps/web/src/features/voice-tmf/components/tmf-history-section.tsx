import * as React from 'react';
import { ChevronDown, ChevronUp, Mic } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDurationSecondsLabel } from '../hooks/use-audio-recorder';
import { useVoiceTmfHistory, useVoiceTmfSessionDetail } from '../hooks/use-voice-tmf';
import { TmfEvaluationSummary } from './tmf-evaluation-summary';

export interface TmfHistorySectionProps {
  patientId?: string;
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

export const TmfHistorySection: React.FC<TmfHistorySectionProps> = ({ patientId }) => {
  const historyQuery = useVoiceTmfHistory(patientId, 20);
  const [expandedSessionId, setExpandedSessionId] = React.useState<string | null>(null);
  const detailQuery = useVoiceTmfSessionDetail(expandedSessionId);

  const items = historyQuery.data?.items ?? [];

  if (historyQuery.isLoading) {
    return (
      <section className="space-y-3" aria-busy="true">
        <h2 className="text-base font-extrabold text-foreground flex items-center gap-2">
          <Mic className="h-4 w-4 text-primary" aria-hidden="true" />
          Avaliações de Voz — Tempo Máximo de Fonação
        </h2>
        <Skeleton className="h-20 w-full rounded-2xl" />
      </section>
    );
  }

  if (historyQuery.isError || items.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3" aria-label="Histórico de Tempo Máximo de Fonação">
      <h2 className="text-base font-extrabold text-foreground flex items-center gap-2">
        <Mic className="h-4 w-4 text-primary" aria-hidden="true" />
        Avaliações de Voz — Tempo Máximo de Fonação ({items.length})
      </h2>

      <div className="space-y-3">
        {items.map((session) => {
          const isExpanded = expandedSessionId === session.id;
          return (
            <div
              key={session.id}
              className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedSessionId(isExpanded ? null : session.id)}
                className="w-full px-5 py-4 flex flex-wrap items-center justify-between gap-4 text-left hover:bg-accent/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-center gap-3.5">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-patient-dark text-patient-dark-foreground text-lg font-extrabold">
                    {session.targetPhoneme}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      TMF — Letra {session.targetPhoneme}
                      {session.patientName ? ` • ${session.patientName}` : ''}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTimePtBr(session.startedAt)} • Faixa: {session.minDurationSeconds}s
                      – {session.maxDurationSeconds}s • Média:{' '}
                      {formatDurationSecondsLabel(session.averageDurationMs)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 text-xs font-bold">
                  <span className="rounded-full bg-brand-amber/15 px-2.5 py-0.5 text-foreground tabular-nums">
                    -{session.belowMinCount}
                  </span>
                  <span className="rounded-full bg-status-easy/15 px-2.5 py-0.5 text-status-easy tabular-nums">
                    ={session.withinRangeCount}
                  </span>
                  <span className="rounded-full bg-destructive/15 px-2.5 py-0.5 text-destructive tabular-nums">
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
                <div className="border-t border-border p-4 bg-background/50">
                  {detailQuery.isLoading || !detailQuery.data ? (
                    <Skeleton className="h-40 w-full rounded-2xl" />
                  ) : (
                    <TmfEvaluationSummary summary={detailQuery.data} canReconfigure={false} />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
