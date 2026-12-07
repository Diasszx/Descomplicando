import { useState } from 'react';
import { ChevronDown, ChevronUp, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import type { GameSessionSummary } from '@fono/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useGameSessionDetail } from '../hooks/use-game-history';

const STATUS_LABELS: Record<GameSessionSummary['status'], string> = {
  IN_PROGRESS: 'Em andamento',
  COMPLETED: 'Concluída',
  ABANDONED: 'Abandonada',
};

const ORIGIN_LABELS: Record<GameSessionSummary['origin'], string> = {
  CLINICA_PRESENCIAL: 'Clínica Presencial',
  CASA_REMOTO: 'Casa (Remoto)',
  TESTE_PROFISSIONAL_AUTONOMO: 'Teste / Autônomo',
};

function SessionAttemptsExpansion({ sessionId }: { sessionId: string }) {
  const detailQuery = useGameSessionDetail(sessionId);

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-2 pt-3">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <p className="pt-3 text-sm text-destructive">
        Não foi possível carregar as tentativas desta sessão.
      </p>
    );
  }

  const { attempts } = detailQuery.data;

  if (attempts.length === 0) {
    return (
      <p className="pt-3 text-sm text-muted-foreground">
        Nenhuma tentativa foi registrada antes do encerramento desta sessão.
      </p>
    );
  }

  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-background">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-border bg-card text-muted-foreground">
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
              <td className="px-3 py-2 font-medium">{attempt.sequenceOrder}</td>
              <td className="px-3 py-2">{attempt.roundNumber}</td>
              <td className="px-3 py-2">{attempt.stimulusLabel}</td>
              <td className="px-3 py-2">{attempt.selectedOptionLabel}</td>
              <td className="px-3 py-2">
                {attempt.isCorrect ? (
                  <span className="inline-flex items-center gap-1 font-medium text-primary">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Acerto
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-medium text-destructive">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Erro
                  </span>
                )}
              </td>
              <td className="px-3 py-2 text-muted-foreground">{attempt.reactionTimeMs} ms</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface SessionHistoryListProps {
  sessions: GameSessionSummary[];
}

export function SessionHistoryList({ sessions }: SessionHistoryListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      {sessions.map((session) => {
        const isExpanded = expandedId === session.id;
        return (
          <article
            key={session.id}
            className="rounded-2xl border border-border bg-card-patient p-4 text-card-foreground shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-foreground">
                    {session.gameName} — {session.levelTitle}
                  </h3>
                  <Badge variant={session.status === 'COMPLETED' ? 'default' : 'secondary'}>
                    {STATUS_LABELS[session.status]}
                  </Badge>
                  <Badge variant="outline">{ORIGIN_LABELS[session.origin]}</Badge>
                </div>

                <p className="text-xs text-muted-foreground">
                  {new Date(session.startedAt).toLocaleString('pt-BR')}
                  {session.patientName ? ` • Paciente: ${session.patientName}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="text-right text-xs">
                  <p className="font-semibold text-foreground">
                    {session.correctCount} acertos / {session.errorCount} erros (
                    {session.accuracyPercentage.toFixed(0)}%)
                  </p>
                  <p className="inline-flex items-center gap-1 text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {session.durationSeconds}s • {session.totalAttempts} tentativas
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedId(isExpanded ? null : session.id)}
                >
                  {isExpanded ? (
                    <>
                      Ocultar tentativas
                      <ChevronUp className="ml-1.5 h-4 w-4" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      Ver tentativas
                      <ChevronDown className="ml-1.5 h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </Button>
              </div>
            </div>

            {isExpanded && <SessionAttemptsExpansion sessionId={session.id} />}
          </article>
        );
      })}
    </div>
  );
}
