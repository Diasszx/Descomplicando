import * as React from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CheckCircle2,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import type { VoiceTmfEvaluationStatus, VoiceTmfSessionDetail } from '@fono/shared';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatDurationSecondsLabel } from '../hooks/use-audio-recorder';
import { TmfAudioPlayer } from './tmf-audio-player';

export interface TmfEvaluationSummaryProps {
  summary: VoiceTmfSessionDetail;
  canReconfigure: boolean;
  onRepeat?: () => void;
  onReconfigure?: () => void;
}

const STATUS_META: Record<
  VoiceTmfEvaluationStatus,
  {
    label: string;
    className: string;
    icon: typeof CheckCircle2;
  }
> = {
  BELOW_MIN: {
    label: 'Abaixo do mínimo',
    className: 'bg-brand-amber/15 text-foreground border-brand-amber/50',
    icon: ArrowDownCircle,
  },
  WITHIN_RANGE: {
    label: 'Dentro do esperado',
    className: 'bg-status-easy/15 text-status-easy border-status-easy/40',
    icon: CheckCircle2,
  },
  ABOVE_MAX: {
    label: 'Acima do máximo',
    className: 'bg-destructive/15 text-destructive border-destructive/40',
    icon: ArrowUpCircle,
  },
};

function formatDeltaLabel(
  durationMs: number,
  minSeconds: number,
  maxSeconds: number,
): string | null {
  if (durationMs < minSeconds * 1000) {
    const diff = ((minSeconds * 1000 - durationMs) / 1000).toFixed(1).replace('.', ',');
    return `-${diff} s do mínimo`;
  }
  if (durationMs > maxSeconds * 1000) {
    const diff = ((durationMs - maxSeconds * 1000) / 1000).toFixed(1).replace('.', ',');
    return `+${diff} s do máximo`;
  }
  return null;
}

export const TmfEvaluationSummary: React.FC<TmfEvaluationSummaryProps> = ({
  summary,
  canReconfigure,
  onRepeat,
  onReconfigure,
}) => {
  return (
    <section
      aria-label="Avaliação final de Tempo Máximo de Fonação"
      className="rounded-3xl border border-border bg-card shadow-sm overflow-hidden"
    >
      {/* Cabeçalho */}
      <div className="bg-tera-hero px-6 py-5 sm:px-8 text-topbar-foreground flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-highlight">
            Avaliação Final • Letra {summary.targetPhoneme}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Resultado do Tempo Máximo de Fonação
          </h2>
          {summary.patientName && (
            <p className="text-xs sm:text-sm text-topbar-foreground/85">
              Paciente: <span className="font-bold">{summary.patientName}</span>
            </p>
          )}
        </div>

        {/* Faixa prescrita em destaque */}
        <div className="flex items-center gap-3 rounded-2xl border border-topbar-foreground/25 bg-topbar-foreground/15 px-4 py-2.5 text-center">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-topbar-muted">
              Mínimo
            </span>
            <span className="text-lg font-extrabold tabular-nums">
              {summary.minDurationSeconds}s
            </span>
          </div>
          <span className="h-7 w-px bg-topbar-foreground/25" aria-hidden="true" />
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-topbar-muted">
              Máximo
            </span>
            <span className="text-lg font-extrabold tabular-nums">
              {summary.maxDurationSeconds}s
            </span>
          </div>
        </div>
      </div>

      <div className="p-6 sm:p-8 space-y-6">
        {/* Métricas consolidadas */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="rounded-2xl border border-border bg-background p-3.5 text-center">
            <span className="block text-[10px] font-bold uppercase text-muted-foreground">
              Média
            </span>
            <span className="text-lg font-extrabold text-foreground tabular-nums">
              {formatDurationSecondsLabel(summary.averageDurationMs)}
            </span>
          </div>
          <div className="rounded-2xl border border-border bg-background p-3.5 text-center">
            <span className="block text-[10px] font-bold uppercase text-muted-foreground">
              Menor tempo
            </span>
            <span className="text-lg font-extrabold text-foreground tabular-nums">
              {formatDurationSecondsLabel(summary.minRecordedMs)}
            </span>
          </div>
          <div className="rounded-2xl border border-border bg-background p-3.5 text-center">
            <span className="block text-[10px] font-bold uppercase text-muted-foreground">
              Maior tempo
            </span>
            <span className="text-lg font-extrabold text-foreground tabular-nums">
              {formatDurationSecondsLabel(summary.maxRecordedMs)}
            </span>
          </div>
          <div className="rounded-2xl border border-brand-amber/40 bg-brand-amber/10 p-3.5 text-center">
            <span className="block text-[10px] font-bold uppercase text-muted-foreground">
              A menos
            </span>
            <span className="text-lg font-extrabold text-foreground tabular-nums">
              {summary.belowMinCount}
            </span>
          </div>
          <div className="rounded-2xl border border-status-easy/40 bg-status-easy/10 p-3.5 text-center">
            <span className="block text-[10px] font-bold uppercase text-muted-foreground">
              Na faixa
            </span>
            <span className="text-lg font-extrabold text-status-easy tabular-nums">
              {summary.withinRangeCount}
            </span>
          </div>
          <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-3.5 text-center">
            <span className="block text-[10px] font-bold uppercase text-muted-foreground">
              A mais
            </span>
            <span className="text-lg font-extrabold text-destructive tabular-nums">
              {summary.aboveMaxCount}
            </span>
          </div>
        </div>

        {/* Lista de tentativas com avaliação e áudio */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-primary">
            Tentativas gravadas ({summary.attempts.length})
          </h3>

          {summary.attempts.length === 0 ? (
            <p className="rounded-xl border border-border bg-background p-4 text-xs text-muted-foreground">
              Nenhuma tentativa registrada nesta sessão.
            </p>
          ) : (
            <div className="space-y-3">
              {summary.attempts.map((attempt) => {
                const meta = STATUS_META[attempt.evaluationStatus];
                const Icon = meta.icon;
                const delta = formatDeltaLabel(
                  attempt.durationMs,
                  summary.minDurationSeconds,
                  summary.maxDurationSeconds,
                );

                return (
                  <div
                    key={attempt.id}
                    className="rounded-2xl border border-border bg-background p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-patient-dark text-patient-dark-foreground text-sm font-extrabold tabular-nums">
                        #{attempt.attemptNumber}
                      </span>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-extrabold text-foreground tabular-nums">
                            {formatDurationSecondsLabel(attempt.durationMs)}
                          </span>
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                              meta.className,
                            )}
                          >
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            {meta.label}
                          </span>
                        </div>
                        {delta && (
                          <span className="block text-[11px] font-medium text-muted-foreground mt-0.5">
                            {delta} (referência: {summary.minDurationSeconds}s a{' '}
                            {summary.maxDurationSeconds}s)
                          </span>
                        )}
                      </div>
                    </div>

                    {attempt.hasAudio ? (
                      <TmfAudioPlayer
                        attemptId={attempt.id}
                        attemptNumber={attempt.attemptNumber}
                        targetPhoneme={summary.targetPhoneme}
                        mimeType={attempt.audioMimeType}
                      />
                    ) : (
                      <span className="text-[11px] text-muted-foreground">
                        Sem arquivo de áudio
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Ações */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-border/70">
          {canReconfigure && onReconfigure && (
            <Button
              type="button"
              variant="outline"
              onClick={onReconfigure}
              className="h-10 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Nova configuração</span>
            </Button>
          )}
          {onRepeat && (
            <Button
              type="button"
              onClick={onRepeat}
              className="h-10 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Executar novamente</span>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
};
