import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Gamepad2,
  Mic,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useVoiceTmfSessionDetail } from '@/features/voice-tmf/hooks/use-voice-tmf';
import { TmfEvaluationSummary } from '@/features/voice-tmf/components/tmf-evaluation-summary';
import { useGameSessionDetail } from '../hooks/use-game-history';
import type { StandardizedActivityReportItem } from '../utils/reports-grouping';

function GameAttemptsDetail({ sessionId }: { sessionId: string }) {
  const detailQuery = useGameSessionDetail(sessionId);

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-8 w-full rounded-lg" />
        <Skeleton className="h-8 w-full rounded-lg" />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <p className="text-xs text-destructive">
        Não foi possível carregar as tentativas desta sessão.
      </p>
    );
  }

  const { attempts } = detailQuery.data;

  if (attempts.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Nenhuma tentativa foi registrada antes do encerramento desta sessão.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-border bg-muted/50 text-muted-foreground">
          <tr>
            <th className="px-3 py-2">#</th>
            <th className="px-3 py-2">Rodada</th>
            <th className="px-3 py-2">Estímulo</th>
            <th className="px-3 py-2">Escolha</th>
            <th className="px-3 py-2">Resultado</th>
            <th className="px-3 py-2">Tempo</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border text-foreground">
          {attempts.map((attempt) => (
            <tr key={attempt.id}>
              <td className="px-3 py-2 font-medium tabular-nums">{attempt.sequenceOrder}</td>
              <td className="px-3 py-2 tabular-nums">{attempt.roundNumber}</td>
              <td className="px-3 py-2">{attempt.stimulusLabel}</td>
              <td className="px-3 py-2">{attempt.selectedOptionLabel}</td>
              <td className="px-3 py-2">
                {attempt.isCorrect ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-primary">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Acerto
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-warm-coral-strong">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Erro
                  </span>
                )}
              </td>
              <td className="px-3 py-2 text-muted-foreground tabular-nums">
                {attempt.reactionTimeMs} ms
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TmfAttemptsDetail({ sessionId }: { sessionId: string }) {
  const detailQuery = useVoiceTmfSessionDetail(sessionId);

  if (detailQuery.isLoading) {
    return <Skeleton className="h-32 w-full rounded-xl" />;
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <p className="text-xs text-destructive">
        Não foi possível carregar os detalhes desta avaliação de voz.
      </p>
    );
  }

  return <TmfEvaluationSummary summary={detailQuery.data} canReconfigure={false} />;
}

export interface StandardizedActivityListProps {
  items: readonly StandardizedActivityReportItem[];
}

export function StandardizedActivityList({ items }: StandardizedActivityListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <section
      aria-label="Lista padronizada de jogos e exercícios"
      className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden"
    >
      {/* Cabeçalho das colunas (desktop) */}
      <div
        aria-hidden="true"
        className="hidden lg:grid lg:grid-cols-12 lg:gap-4 border-b border-border bg-muted/40 px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
      >
        <div className="col-span-4">Atividade</div>
        <div className="col-span-2">Etapa / Alvo</div>
        <div className="col-span-2">Data e duração</div>
        <div className="col-span-2">Resultado</div>
        <div className="col-span-1 text-right">Desempenho</div>
        <div className="col-span-1 text-right">Detalhes</div>
      </div>

      <ul className="divide-y divide-border">
        {items.map((item) => {
          const isExpanded = expandedId === item.id;
          return (
            <li key={item.id} className="transition-colors hover:bg-muted/20">
              <div className="grid grid-cols-1 gap-3 px-4 py-4 sm:px-5 lg:grid-cols-12 lg:items-center lg:gap-4">
                {/* Atividade */}
                <div className="lg:col-span-4 space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={item.kind === 'exercicio' ? 'coral' : 'default'}>
                      {item.kind === 'exercicio' ? (
                        <>
                          <Mic className="mr-1 h-3 w-3" aria-hidden="true" />
                          {item.kindLabel}
                        </>
                      ) : (
                        <>
                          <Gamepad2 className="mr-1 h-3 w-3" aria-hidden="true" />
                          {item.kindLabel}
                        </>
                      )}
                    </Badge>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {item.originLabel} • {item.statusLabel}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-foreground truncate">{item.name}</p>
                </div>

                {/* Etapa / Alvo */}
                <div className="lg:col-span-2">
                  <span className="inline-flex items-center rounded-full border border-warm-peach-border bg-warm-peach px-2.5 py-0.5 text-[11px] font-semibold text-warm-peach-foreground">
                    {item.stageLabel}
                  </span>
                </div>

                {/* Data e duração */}
                <div className="lg:col-span-2 text-xs text-foreground space-y-0.5">
                  <p className="font-medium tabular-nums">{item.dateLabel}</p>
                  <p className="inline-flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                    <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{item.durationLabel}</span>
                  </p>
                </div>

                {/* Resultado padronizado */}
                <div className="lg:col-span-2 text-xs font-semibold text-foreground tabular-nums">
                  {item.resultSummaryLabel}
                </div>

                {/* Percentual */}
                <div className="lg:col-span-1 flex lg:justify-end">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums',
                      item.performancePercentage >= 70
                        ? 'bg-accent text-primary'
                        : 'bg-warm-coral-subtle text-warm-coral-subtle-foreground',
                    )}
                  >
                    {item.performancePercentage}%
                  </span>
                </div>

                {/* Ação Expandir */}
                <div className="lg:col-span-1 flex lg:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-expanded={isExpanded}
                    aria-label={
                      isExpanded
                        ? `Ocultar detalhes de ${item.name}`
                        : `Ver detalhes de ${item.name}`
                    }
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                    className="h-8 rounded-xl px-2.5 text-xs"
                  >
                    <span className="lg:sr-only mr-1">
                      {isExpanded ? 'Ocultar' : 'Detalhes'}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
              </div>

              {isExpanded && (
                <div className="border-t border-border bg-background/60 p-4 sm:px-5">
                  {item.kind === 'jogo' ? (
                    <GameAttemptsDetail sessionId={item.sessionId} />
                  ) : (
                    <TmfAttemptsDetail sessionId={item.sessionId} />
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
