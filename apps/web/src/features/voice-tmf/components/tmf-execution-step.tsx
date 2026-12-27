import * as React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Mic,
  RotateCcw,
  Square,
} from 'lucide-react';
import type {
  StartVoiceTmfSessionResponse,
  VoiceTmfAttemptSummary,
} from '@fono/shared';
import { Button } from '@/components/ui/button';
import {
  formatDurationSecondsLabel,
  formatDurationTimer,
  useAudioRecorder,
  type RecordedAudioResult,
} from '../hooks/use-audio-recorder';
import { useFinishVoiceTmfSession, useRecordVoiceTmfAttempt } from '../hooks/use-voice-tmf';
import type { VoiceTmfSessionDetail } from '@fono/shared';

export interface TmfExecutionStepProps {
  session: StartVoiceTmfSessionResponse;
  onComplete: (summary: VoiceTmfSessionDetail) => void;
  onAbandon: () => void;
}

const SAFETY_MAX_DURATION_MS = 120_000;

export const TmfExecutionStep: React.FC<TmfExecutionStepProps> = ({
  session,
  onComplete,
  onAbandon,
}) => {
  const recorder = useAudioRecorder();
  const recordAttemptMutation = useRecordVoiceTmfAttempt();
  const finishSessionMutation = useFinishVoiceTmfSession();

  const [currentAttempt, setCurrentAttempt] = React.useState(1);
  const [completedAttempts, setCompletedAttempts] = React.useState<VoiceTmfAttemptSummary[]>([]);
  const [restSecondsLeft, setRestSecondsLeft] = React.useState<number | null>(null);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [pendingRetry, setPendingRetry] = React.useState<RecordedAudioResult | null>(null);

  const isResting = restSecondsLeft !== null && restSecondsLeft > 0;
  const isSaving = recordAttemptMutation.isPending || finishSessionMutation.isPending;

  // Contagem regressiva do intervalo entre repetições
  React.useEffect(() => {
    if (restSecondsLeft === null || restSecondsLeft <= 0) return;
    const timer = window.setTimeout(() => {
      setRestSecondsLeft((prev) => (prev !== null && prev > 1 ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [restSecondsLeft]);

  const submitRecordedAttempt = React.useCallback(
    async (recorded: RecordedAudioResult, attemptNumber: number) => {
      setUploadError(null);
      setPendingRetry(null);
      try {
        const saved = await recordAttemptMutation.mutateAsync({
          sessionId: session.sessionId,
          payload: {
            attemptNumber,
            durationMs: recorded.durationMs,
            ...(recorded.base64
              ? {
                  audioBase64: recorded.base64,
                  audioMimeType: recorded.mimeType,
                }
              : {}),
          },
        });

        setCompletedAttempts((prev) =>
          [...prev.filter((a) => a.attemptNumber !== attemptNumber), saved].sort(
            (a, b) => a.attemptNumber - b.attemptNumber,
          ),
        );

        if (attemptNumber >= session.repetitions) {
          const summary = await finishSessionMutation.mutateAsync({
            sessionId: session.sessionId,
            payload: { status: 'COMPLETED' },
          });
          onComplete(summary);
        } else {
          setCurrentAttempt(attemptNumber + 1);
          recorder.resetTimer();
          if (session.intervalSeconds > 0) {
            setRestSecondsLeft(session.intervalSeconds);
          }
        }
      } catch {
        setPendingRetry(recorded);
        setUploadError(
          'Não foi possível salvar a gravação desta tentativa. Clique em tentar novamente.',
        );
      }
    },
    [recordAttemptMutation, finishSessionMutation, session, onComplete, recorder],
  );

  const handleStopAndSave = React.useCallback(async () => {
    const result = await recorder.stopRecording();
    if (!result) return;
    await submitRecordedAttempt(result, currentAttempt);
  }, [recorder, currentAttempt, submitRecordedAttempt]);

  // Limite de segurança de gravação contínua (120 s)
  React.useEffect(() => {
    if (recorder.isRecording && recorder.elapsedMs >= SAFETY_MAX_DURATION_MS) {
      void handleStopAndSave();
    }
  }, [recorder.isRecording, recorder.elapsedMs, handleStopAndSave]);

  const handleAbandon = async () => {
    if (recorder.isRecording) {
      await recorder.stopRecording();
    }
    try {
      await finishSessionMutation.mutateAsync({
        sessionId: session.sessionId,
        payload: { status: 'ABANDONED' },
      });
    } catch {
      // Permite sair mesmo se a chamada falhar
    }
    onAbandon();
  };

  const progressPct = Math.round((completedAttempts.length / session.repetitions) * 100);

  return (
    <section
      aria-label="Execução do teste de Tempo Máximo de Fonação"
      className="rounded-3xl border border-border bg-card shadow-md overflow-hidden"
    >
      {/* Barra superior com progresso */}
      <div className="bg-tera-shell px-6 py-4 text-topbar-foreground flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-highlight">
            Tempo Máximo de Fonação
          </span>
          <h2 className="text-base sm:text-lg font-extrabold">
            Teste {Math.min(currentAttempt, session.repetitions)} de {session.repetitions}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void handleAbandon()}
          disabled={isSaving}
          className="text-xs font-semibold text-topbar-muted hover:text-topbar-foreground transition-colors rounded-lg px-2.5 py-1.5 border border-topbar-foreground/20 hover:bg-topbar-foreground/10"
        >
          Encerrar
        </button>
      </div>

      {/* Trilha de progresso */}
      <div className="h-1.5 w-full bg-border">
        <div
          className="h-full bg-primary transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="p-6 sm:p-10 flex flex-col items-center text-center space-y-6">
        {(recorder.error || uploadError) && (
          <div
            role="alert"
            className="w-full max-w-lg flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-semibold text-destructive text-left"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{uploadError ?? recorder.error}</span>
            </div>
            {pendingRetry && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isSaving}
                onClick={() => void submitRecordedAttempt(pendingRetry, currentAttempt)}
                className="h-8 rounded-lg text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                Tentar novamente
              </Button>
            )}
          </div>
        )}

        {/* Letra Alvo em destaque */}
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {isResting ? 'Respire e descanse a voz' : 'Sustente o som da letra'}
          </span>
          <div
            aria-label={`Letra alvo: ${session.targetPhoneme}`}
            className="mx-auto flex h-32 w-32 sm:h-40 sm:w-40 items-center justify-center rounded-3xl bg-patient-dark text-patient-dark-foreground text-6xl sm:text-7xl font-extrabold shadow-xl ring-4 ring-primary/15"
          >
            {session.targetPhoneme}
          </div>
        </div>

        {/* Estado de descanso vocal ou gravação */}
        {isResting ? (
          <div className="space-y-4 w-full max-w-sm rounded-2xl border border-border bg-background p-6">
            <div className="flex items-center justify-center gap-2 text-primary font-bold">
              <Clock className="h-5 w-5" aria-hidden="true" />
              <span>Intervalo de descanso</span>
            </div>
            <p className="text-5xl font-extrabold text-foreground tabular-nums">
              {restSecondsLeft}s
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRestSecondsLeft(null)}
              className="w-full h-10 rounded-xl text-xs font-bold"
            >
              Iniciar próxima agora
            </Button>
          </div>
        ) : (
          <div className="space-y-5 w-full max-w-md">
            {/* Cronômetro ao vivo */}
            <div
              role="timer"
              aria-live="off"
              className="rounded-2xl border border-border bg-background px-6 py-4 space-y-2"
            >
              <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                {recorder.isRecording ? 'Gravando agora' : 'Cronômetro'}
              </span>
              <span className="block text-5xl sm:text-6xl font-extrabold tracking-tight text-foreground tabular-nums">
                {formatDurationTimer(recorder.elapsedMs)}
              </span>

              {/* Medidor visual de nível de voz */}
              {recorder.isRecording && (
                <div className="pt-2 space-y-1">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-border">
                    <div
                      className="h-full rounded-full bg-highlight transition-all duration-75"
                      style={{ width: `${Math.max(6, recorder.audioLevel)}%` }}
                    />
                  </div>
                  <span className="block text-[11px] text-muted-foreground">
                    Captação de microfone ativa
                  </span>
                </div>
              )}
            </div>

            {/* Botão principal Iniciar / Finalizar */}
            {recorder.isRecording ? (
              <Button
                type="button"
                disabled={isSaving}
                onClick={() => void handleStopAndSave()}
                className="w-full h-14 rounded-2xl bg-destructive hover:bg-destructive/90 text-destructive-foreground text-base font-extrabold shadow-lg inline-flex items-center justify-center gap-2.5"
              >
                <Square className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>Finalizar gravação</span>
              </Button>
            ) : (
              <Button
                type="button"
                disabled={isSaving || Boolean(pendingRetry)}
                onClick={() => void recorder.startRecording()}
                className="w-full h-14 rounded-2xl bg-primary hover:bg-primary-hover text-primary-foreground text-base font-extrabold shadow-lg inline-flex items-center justify-center gap-2.5"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    <span>Salvando gravação...</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-5 w-5" aria-hidden="true" />
                    <span>Iniciar gravação</span>
                  </>
                )}
              </Button>
            )}
          </div>
        )}

        {/* Tentativas já registradas nesta sessão */}
        {completedAttempts.length > 0 && (
          <div className="w-full max-w-lg pt-4 border-t border-border/70 flex flex-wrap items-center justify-center gap-2">
            {completedAttempts.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-foreground tabular-nums"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-status-easy" aria-hidden="true" />
                <span>
                  #{item.attemptNumber}: {formatDurationSecondsLabel(item.durationMs)}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
