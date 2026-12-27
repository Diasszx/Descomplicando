import * as React from 'react';
import {
  AlertCircle,
  Loader2,
  Mic,
  Play,
  Send,
  SlidersHorizontal,
} from 'lucide-react';
import {
  VOICE_TMF_PRESET_PHONEMES,
  type VoiceTmfProtocolFields,
} from '@fono/shared';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface TmfConfigStepProps {
  initialValues?: VoiceTmfProtocolFields;
  selectedPatientName?: string | null;
  isStarting: boolean;
  isSavingPrescription: boolean;
  onStartNow: (config: VoiceTmfProtocolFields) => void;
  onPrescribe: (config: VoiceTmfProtocolFields) => void;
}

export const TmfConfigStep: React.FC<TmfConfigStepProps> = ({
  initialValues,
  selectedPatientName,
  isStarting,
  isSavingPrescription,
  onStartNow,
  onPrescribe,
}) => {
  const initialPhoneme = initialValues?.targetPhoneme ?? 'A';
  const isInitialPreset = (VOICE_TMF_PRESET_PHONEMES as ReadonlyArray<string>).includes(
    initialPhoneme,
  );

  const [selectedPreset, setSelectedPreset] = React.useState<string>(
    isInitialPreset ? initialPhoneme : 'CUSTOM',
  );
  const [customPhoneme, setCustomPhoneme] = React.useState<string>(
    isInitialPreset ? '' : initialPhoneme,
  );
  const [repetitions, setRepetitions] = React.useState<number>(initialValues?.repetitions ?? 3);
  const [minDurationSeconds, setMinDurationSeconds] = React.useState<number>(
    initialValues?.minDurationSeconds ?? 8,
  );
  const [maxDurationSeconds, setMaxDurationSeconds] = React.useState<number>(
    initialValues?.maxDurationSeconds ?? 20,
  );
  const [intervalSeconds, setIntervalSeconds] = React.useState<number>(
    initialValues?.intervalSeconds ?? 5,
  );
  const [validationError, setValidationError] = React.useState<string | null>(null);

  const resolveConfig = (): VoiceTmfProtocolFields | null => {
    const rawPhoneme = selectedPreset === 'CUSTOM' ? customPhoneme : selectedPreset;
    const targetPhoneme = rawPhoneme.trim().toUpperCase();

    if (!targetPhoneme) {
      setValidationError('Selecione uma letra ou informe um fonema personalizado.');
      return null;
    }
    if (!Number.isInteger(repetitions) || repetitions < 1 || repetitions > 10) {
      setValidationError('Informe entre 1 e 10 repetições.');
      return null;
    }
    if (
      !Number.isInteger(minDurationSeconds) ||
      minDurationSeconds < 1 ||
      minDurationSeconds > 120
    ) {
      setValidationError('O tempo mínimo deve ficar entre 1 e 120 segundos.');
      return null;
    }
    if (
      !Number.isInteger(maxDurationSeconds) ||
      maxDurationSeconds < 1 ||
      maxDurationSeconds > 120
    ) {
      setValidationError('O tempo máximo deve ficar entre 1 e 120 segundos.');
      return null;
    }
    if (maxDurationSeconds < minDurationSeconds) {
      setValidationError('O tempo máximo deve ser maior ou igual ao tempo mínimo.');
      return null;
    }
    if (!Number.isInteger(intervalSeconds) || intervalSeconds < 0 || intervalSeconds > 120) {
      setValidationError('O intervalo deve ficar entre 0 e 120 segundos.');
      return null;
    }

    setValidationError(null);
    return {
      targetPhoneme,
      repetitions,
      minDurationSeconds,
      maxDurationSeconds,
      intervalSeconds,
    };
  };

  const handleStart = () => {
    const config = resolveConfig();
    if (config) onStartNow(config);
  };

  const handlePrescribe = () => {
    const config = resolveConfig();
    if (config) onPrescribe(config);
  };

  const previewPhoneme =
    (selectedPreset === 'CUSTOM' ? customPhoneme : selectedPreset).trim().toUpperCase() || '?';
  const isBusy = isStarting || isSavingPrescription;

  return (
    <section
      aria-label="Configuração do teste de Tempo Máximo de Fonação"
      className="rounded-3xl border border-border bg-card shadow-sm overflow-hidden"
    >
      {/* Cabeçalho Tera */}
      <div className="bg-tera-hero px-6 py-5 sm:px-8 text-topbar-foreground flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-highlight">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Área da Voz • Configuração do Terapeuta</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Tempo Máximo de Fonação (TMF)
          </h2>
          <p className="text-xs sm:text-sm text-topbar-foreground/85">
            Defina a letra alvo, repetições, faixa esperada de tempo e descanso entre tentativas.
          </p>
        </div>

        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-topbar-foreground/25 bg-topbar-foreground/15 text-3xl font-extrabold shadow-xs">
          <span aria-hidden="true">{previewPhoneme}</span>
        </div>
      </div>

      <div className="p-6 sm:p-8 space-y-6">
        {validationError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-semibold text-destructive"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Seleção de Letra / Fonema */}
        <div className="space-y-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-primary">
              1. Letra ou fonema alvo
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Escolha uma vogal sustentada, fricativa (relação s/z) ou informe outro som.
            </p>
          </div>

          <div
            role="group"
            aria-label="Selecionar letra ou fonema alvo"
            className="flex flex-wrap gap-2.5"
          >
            {VOICE_TMF_PRESET_PHONEMES.map((phoneme) => {
              const isSelected = selectedPreset === phoneme;
              return (
                <button
                  key={phoneme}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedPreset(phoneme);
                    setValidationError(null);
                  }}
                  className={cn(
                    'h-12 min-w-[3.25rem] px-4 rounded-2xl border text-base font-extrabold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary shadow-sm ring-2 ring-primary/20'
                      : 'bg-background text-foreground border-border hover:border-primary/50 hover:bg-accent',
                  )}
                >
                  {phoneme}
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={selectedPreset === 'CUSTOM'}
              onClick={() => {
                setSelectedPreset('CUSTOM');
                setValidationError(null);
              }}
              className={cn(
                'h-12 px-4 rounded-2xl border text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                selectedPreset === 'CUSTOM'
                  ? 'bg-primary text-primary-foreground border-primary shadow-sm ring-2 ring-primary/20'
                  : 'bg-background text-foreground border-border hover:border-primary/50 hover:bg-accent',
              )}
            >
              Outro
            </button>
          </div>

          {selectedPreset === 'CUSTOM' && (
            <div className="max-w-xs pt-1">
              <label
                htmlFor="tmf-custom-phoneme"
                className="block text-xs font-semibold text-foreground mb-1"
              >
                Letra ou fonema personalizado
              </label>
              <input
                id="tmf-custom-phoneme"
                type="text"
                maxLength={10}
                value={customPhoneme}
                onChange={(e) => {
                  setCustomPhoneme(e.target.value);
                  setValidationError(null);
                }}
                placeholder="Ex: F, V, M"
                className="w-full h-10 px-3.5 rounded-xl bg-background border border-border text-sm font-bold uppercase text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
          )}
        </div>

        {/* Parâmetros Numéricos */}
        <div className="space-y-3 pt-2 border-t border-border/70">
          <h3 className="text-xs font-bold uppercase tracking-wider text-primary">
            2. Parâmetros do teste
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="tmf-repetitions" className="block text-xs font-semibold text-foreground">
                Repetições
              </label>
              <input
                id="tmf-repetitions"
                type="number"
                min={1}
                max={10}
                value={repetitions}
                onChange={(e) => setRepetitions(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-xl bg-background border border-border text-sm font-bold text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <span className="block text-[11px] text-muted-foreground">De 1 a 10 testes</span>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="tmf-min-duration"
                className="block text-xs font-semibold text-foreground"
              >
                Tempo mínimo (s)
              </label>
              <input
                id="tmf-min-duration"
                type="number"
                min={1}
                max={120}
                value={minDurationSeconds}
                onChange={(e) => setMinDurationSeconds(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-xl bg-background border border-border text-sm font-bold text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <span className="block text-[11px] text-muted-foreground">Referência inferior</span>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="tmf-max-duration"
                className="block text-xs font-semibold text-foreground"
              >
                Tempo máximo (s)
              </label>
              <input
                id="tmf-max-duration"
                type="number"
                min={1}
                max={120}
                value={maxDurationSeconds}
                onChange={(e) => setMaxDurationSeconds(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-xl bg-background border border-border text-sm font-bold text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <span className="block text-[11px] text-muted-foreground">Referência superior</span>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tmf-interval" className="block text-xs font-semibold text-foreground">
                Intervalo entre testes (s)
              </label>
              <input
                id="tmf-interval"
                type="number"
                min={0}
                max={120}
                value={intervalSeconds}
                onChange={(e) => setIntervalSeconds(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-xl bg-background border border-border text-sm font-bold text-foreground tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <span className="block text-[11px] text-muted-foreground">Descanso vocal</span>
            </div>
          </div>
        </div>

        {/* Ações */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border/70">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Mic className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
            <span>
              {selectedPatientName
                ? `Paciente ativo: ${selectedPatientName}`
                : 'Sem paciente selecionado (modo teste local)'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {selectedPatientName && (
              <Button
                type="button"
                variant="outline"
                disabled={isBusy}
                onClick={handlePrescribe}
                className="h-11 rounded-xl px-4 text-xs font-bold inline-flex items-center gap-2"
              >
                {isSavingPrescription ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4 text-primary" aria-hidden="true" />
                )}
                <span>Prescrever para o paciente</span>
              </Button>
            )}

            <Button
              type="button"
              disabled={isBusy}
              onClick={handleStart}
              className="h-11 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground px-5 text-sm font-bold inline-flex items-center gap-2 shadow-sm"
            >
              {isStarting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              )}
              <span>Iniciar teste agora</span>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};
