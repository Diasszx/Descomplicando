import * as React from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, Loader2, Mic, Play } from 'lucide-react';
import type {
  StartVoiceTmfSessionResponse,
  VoiceTmfProtocolFields,
  VoiceTmfSessionDetail,
} from '@fono/shared';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { GamesAppShell } from '@/features/games/components/games-app-shell';
import { ActivePatientBanner } from '@/features/patients/components/active-patient-banner';
import { useClinicalContext } from '@/features/patients/context/clinical-context';
import { TmfConfigStep } from '../components/tmf-config-step';
import { TmfExecutionStep } from '../components/tmf-execution-step';
import { TmfEvaluationSummary } from '../components/tmf-evaluation-summary';
import {
  useActiveVoiceTmfPrescription,
  useSaveVoiceTmfPrescription,
  useStartVoiceTmfSession,
} from '../hooks/use-voice-tmf';

type TmfViewStage = 'config' | 'execute' | 'summary';

function extractVoiceErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 404) {
      return 'O endpoint de Tempo Máximo de Fonação ainda não está disponível na API (aguarde o deploy concluir ou reinicie o servidor local).';
    }
    const data = error.response?.data as { message?: unknown } | undefined;
    if (typeof data?.message === 'string' && data.message.trim().length > 0) {
      return data.message;
    }
    if (Array.isArray(data?.message) && typeof data.message[0] === 'string') {
      return data.message[0];
    }
  }
  return fallback;
}

export function VoiceTmfPage() {
  const { session } = useAuth();
  const isPatient = session?.user.role === 'PACIENTE';
  const { selectedPatient } = useClinicalContext();

  const activePrescriptionQuery = useActiveVoiceTmfPrescription(
    isPatient ? undefined : selectedPatient?.id,
    isPatient || Boolean(selectedPatient?.id),
  );
  const savePrescriptionMutation = useSaveVoiceTmfPrescription();
  const startSessionMutation = useStartVoiceTmfSession();

  const [stage, setStage] = React.useState<TmfViewStage>('config');
  const [activeSession, setActiveSession] = React.useState<StartVoiceTmfSessionResponse | null>(
    null,
  );
  const [summary, setSummary] = React.useState<VoiceTmfSessionDetail | null>(null);
  const [lastConfig, setLastConfig] = React.useState<VoiceTmfProtocolFields | undefined>(undefined);
  const [pageError, setPageError] = React.useState<string | null>(null);

  const prescription = activePrescriptionQuery.data?.prescription ?? null;

  const handleStartTherapistTest = async (config: VoiceTmfProtocolFields) => {
    setPageError(null);
    setLastConfig(config);
    try {
      const started = await startSessionMutation.mutateAsync({
        ...(selectedPatient ? { patientId: selectedPatient.id } : {}),
        ...config,
      });
      setActiveSession(started);
      setSummary(null);
      setStage('execute');
    } catch (error) {
      setPageError(
        extractVoiceErrorMessage(error, 'Não foi possível iniciar o teste agora. Tente novamente.'),
      );
    }
  };

  const handlePrescribe = async (config: VoiceTmfProtocolFields) => {
    if (!selectedPatient) return;
    setPageError(null);
    setLastConfig(config);
    try {
      await savePrescriptionMutation.mutateAsync({
        patientId: selectedPatient.id,
        ...config,
      });
      toast.success(
        `Prescrição de TMF (letra ${config.targetPhoneme}) salva para ${selectedPatient.name}!`,
      );
    } catch (error) {
      setPageError(
        extractVoiceErrorMessage(error, 'Não foi possível salvar a prescrição para este paciente.'),
      );
    }
  };

  const handleStartPatientExecution = async () => {
    setPageError(null);
    try {
      const started = await startSessionMutation.mutateAsync({});
      setActiveSession(started);
      setSummary(null);
      setStage('execute');
    } catch (error) {
      setPageError(
        extractVoiceErrorMessage(error, 'Não foi possível iniciar seu exercício prescrito agora.'),
      );
    }
  };

  // PACIENTE: nunca vê a Tela 1 de configuração
  const renderPatientView = () => {
    if (stage === 'execute' && activeSession) {
      return (
        <TmfExecutionStep
          session={activeSession}
          onComplete={(detail) => {
            setSummary(detail);
            setStage('summary');
          }}
          onAbandon={() => {
            setActiveSession(null);
            setStage('config');
          }}
        />
      );
    }

    if (stage === 'summary' && summary) {
      return (
        <TmfEvaluationSummary
          summary={summary}
          canReconfigure={false}
          onRepeat={() => void handleStartPatientExecution()}
        />
      );
    }

    if (activePrescriptionQuery.isLoading) {
      return <Skeleton className="h-72 w-full rounded-3xl" />;
    }

    if (!prescription) {
      return (
        <section className="rounded-3xl border border-border bg-card p-10 text-center space-y-3 shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Mic className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-extrabold text-foreground">
            Nenhuma prescrição ativa ainda
          </h2>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">
            Assim que seu fonoaudiólogo prescrever o exercício de Tempo Máximo de Fonação, ele
            estará disponível aqui para você gravar e enviar.
          </p>
        </section>
      );
    }

    return (
      <section className="rounded-3xl border border-border bg-card shadow-md overflow-hidden">
        <div className="bg-tera-hero px-6 py-5 sm:px-8 text-topbar-foreground">
          <span className="text-[11px] font-bold uppercase tracking-wider text-highlight">
            Exercício Prescrito • Área da Voz
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold mt-0.5">
            Tempo Máximo de Fonação
          </h2>
        </div>

        <div className="p-8 flex flex-col items-center text-center space-y-6">
          <div className="flex h-28 w-28 items-center justify-center rounded-3xl bg-patient-dark text-patient-dark-foreground text-6xl font-extrabold shadow-lg">
            {prescription.targetPhoneme}
          </div>

          <p className="text-sm text-muted-foreground max-w-md">
            Você fará <strong>{prescription.repetitions}</strong>{' '}
            {prescription.repetitions === 1 ? 'gravação' : 'gravações'} sustentando a letra{' '}
            <strong>{prescription.targetPhoneme}</strong>, com intervalo de{' '}
            <strong>{prescription.intervalSeconds}s</strong> entre elas.
          </p>

          <Button
            type="button"
            disabled={startSessionMutation.isPending}
            onClick={() => void handleStartPatientExecution()}
            className="h-12 rounded-2xl bg-primary hover:bg-primary-hover text-primary-foreground px-8 text-sm font-extrabold inline-flex items-center gap-2 shadow-md"
          >
            {startSessionMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            )}
            <span>Começar exercício</span>
          </Button>
        </div>
      </section>
    );
  };

  return (
    <GamesAppShell
      pageTitle="Tempo Máximo de Fonação"
      pageSubtitle="Área da Voz • Avaliação vocal com gravação de áudio e cronômetro."
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/jogos"
            className="inline-flex h-9 items-center justify-center rounded-xl border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Voltar para Jogos &amp; Exercícios
          </Link>
        </div>

        {!isPatient && <ActivePatientBanner showSelectorWhenEmpty />}

        {pageError && (
          <Alert variant="destructive">
            <AlertDescription>{pageError}</AlertDescription>
          </Alert>
        )}

        {isPatient ? (
          renderPatientView()
        ) : stage === 'execute' && activeSession ? (
          <TmfExecutionStep
            session={activeSession}
            onComplete={(detail) => {
              setSummary(detail);
              setStage('summary');
            }}
            onAbandon={() => {
              setActiveSession(null);
              setStage('config');
            }}
          />
        ) : stage === 'summary' && summary ? (
          <TmfEvaluationSummary
            summary={summary}
            canReconfigure
            onReconfigure={() => setStage('config')}
            onRepeat={() => {
              const cfg = lastConfig ?? {
                targetPhoneme: summary.targetPhoneme,
                repetitions: summary.repetitions,
                minDurationSeconds: summary.minDurationSeconds,
                maxDurationSeconds: summary.maxDurationSeconds,
                intervalSeconds: summary.intervalSeconds,
              };
              void handleStartTherapistTest(cfg);
            }}
          />
        ) : (
          <TmfConfigStep
            {...(lastConfig
              ? { initialValues: lastConfig }
              : prescription
                ? {
                    initialValues: {
                      targetPhoneme: prescription.targetPhoneme,
                      repetitions: prescription.repetitions,
                      minDurationSeconds: prescription.minDurationSeconds,
                      maxDurationSeconds: prescription.maxDurationSeconds,
                      intervalSeconds: prescription.intervalSeconds,
                    },
                  }
                : {})}
            selectedPatientName={selectedPatient?.name ?? null}
            isStarting={startSessionMutation.isPending}
            isSavingPrescription={savePrescriptionMutation.isPending}
            onStartNow={(cfg) => void handleStartTherapistTest(cfg)}
            onPrescribe={(cfg) => void handlePrescribe(cfg)}
          />
        )}
      </div>
    </GamesAppShell>
  );
}
