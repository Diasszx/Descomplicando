import * as React from 'react';
import { Calendar, Clock, Gamepad2, History, LogIn, X } from 'lucide-react';
import type { GameSessionStatus, PatientSummary } from '@fono/shared';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useGameHistory } from '@/features/games/hooks/use-game-history';
import { formatPatientLastLogin } from '../types';

const STATUS_LABELS: Record<GameSessionStatus, string> = {
  IN_PROGRESS: 'Em andamento',
  COMPLETED: 'Concluída',
  ABANDONED: 'Abandonada',
};

function formatDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

export interface PatientAccessHistoryModalProps {
  patient: PatientSummary | null;
  onClose: () => void;
  onOpenFullHistory: (patient: PatientSummary) => void;
}

export const PatientAccessHistoryModal: React.FC<PatientAccessHistoryModalProps> = ({
  patient,
  onClose,
  onOpenFullHistory,
}) => {
  const historyQuery = useGameHistory(patient?.id, 10);
  const sessions = historyQuery.data?.items ?? [];

  React.useEffect(() => {
    if (!patient) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [patient, onClose]);

  if (!patient) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-dark/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="patient-access-history-title"
        className="animate-modal-in w-full max-w-2xl max-h-[90vh] rounded-2xl border border-border bg-card text-card-foreground shadow-xl flex flex-col overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 bg-surface-dark px-6 py-4 text-surface-dark-foreground">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-dark-foreground/15 text-highlight">
              <History className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="patient-access-history-title"
                className="truncate text-base font-bold tracking-tight"
              >
                Histórico de acessos — {patient.name}
              </h2>
              <p className="truncate text-xs text-surface-dark-foreground/75">{patient.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar histórico de acessos"
            className="rounded-lg p-1.5 text-surface-dark-foreground/80 hover:bg-surface-dark-foreground/15 hover:text-surface-dark-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Resumo de datas */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-light-subtle text-brand-light">
                <Calendar className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Cadastro em
                </span>
                <span className="block truncate text-xs font-bold text-foreground tabular-nums">
                  {formatDateTime(patient.createdAt)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-highlight-subtle text-highlight-foreground">
                {patient.lastLoginAt ? (
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Clock className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Último login
                </span>
                <span className="block truncate text-xs font-bold text-foreground tabular-nums">
                  {formatPatientLastLogin(patient.lastLoginAt)}
                </span>
              </div>
            </div>
          </div>

          {/* Sessões recentes */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Sessões e acessos recentes
            </h3>

            {historyQuery.isLoading ? (
              <div className="space-y-2.5" aria-busy="true">
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
              </div>
            ) : historyQuery.isError ? (
              <p className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                Não foi possível carregar as sessões deste paciente no momento.
              </p>
            ) : sessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-background p-8 text-center">
                <Gamepad2 className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
                <p className="text-xs font-semibold text-foreground">
                  Nenhuma sessão registrada ainda
                </p>
                <p className="text-[11px] text-muted-foreground max-w-sm">
                  Assim que este paciente jogar ou você executar uma partida com ele selecionado, o
                  histórico aparecerá aqui.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {sessions.map((session) => (
                  <li
                    key={session.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-foreground">
                        {session.gameName}
                      </p>
                      <p className="text-[11px] text-muted-foreground tabular-nums">
                        Nível {session.levelNumber} • {formatDateTime(session.startedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-secondary-foreground">
                        {STATUS_LABELS[session.status]}
                      </span>
                      <span className="rounded-full bg-highlight-subtle px-2.5 py-0.5 text-[11px] font-bold text-highlight-foreground tabular-nums">
                        {Math.round(session.accuracyPercentage)}%
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card px-6 py-4">
          <Button type="button" variant="outline" size="sm" onClick={onClose} className="rounded-xl">
            Fechar
          </Button>
          <Button
            type="button"
            variant="gamified"
            size="sm"
            onClick={() => onOpenFullHistory(patient)}
            className="rounded-xl inline-flex items-center gap-2"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            <span>Abrir na sessão Histórico</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
