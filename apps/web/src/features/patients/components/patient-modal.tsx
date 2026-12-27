import * as React from 'react';
import { useForm, type FieldPath } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import { toast } from 'sonner';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  Gamepad2,
  Loader2,
  Mail,
  RotateCcw,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  CreatePatientRequestSchema,
  DEFAULT_WEEKLY_GOAL_TIMEZONE_LABEL,
  PATIENT_AGE_GROUPS,
  UpdatePatientRequestSchema,
  type CreatePatientFormInput,
  type CreatePatientRequest,
  type GameCatalogItem,
  type PatientSummary,
} from '@fono/shared';
import { TeraLogoMark } from '@/components/layout/tera-logo';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useGamesCatalog } from '@/features/games/hooks/use-games-catalog';
import { cn } from '@/lib/utils';
import { useCreatePatient } from '../hooks/use-create-patient';
import { useUpdatePatient } from '../hooks/use-update-patient';
import {
  formatPatientAgeLabel,
  inferAgeGroupFromBirthDate,
  MECHANIC_LABELS,
} from '../types';
import { WeeklyGoalFields } from './weekly-goal-fields';

export interface PatientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (patient: PatientSummary) => void;
  initialPatient?: PatientSummary | null | undefined;
  onUpdated?: ((patient: PatientSummary) => void) | undefined;
}

interface WizardStepDefinition {
  id: 'personal' | 'access' | 'games' | 'goal' | 'summary';
  title: string;
  description: string;
  fields: ReadonlyArray<FieldPath<CreatePatientFormInput>>;
}

const WIZARD_STEPS: ReadonlyArray<WizardStepDefinition> = [
  {
    id: 'personal',
    title: 'Dados Pessoais',
    description: 'Informe a identificação básica do paciente para o prontuário.',
    fields: ['name', 'birthDate', 'ageGroup'],
  },
  {
    id: 'access',
    title: 'Credenciais de Acesso',
    description: 'Defina os dados de login que o paciente ou responsável usará.',
    fields: ['email', 'temporaryPassword'],
  },
  {
    id: 'games',
    title: 'Jogos Terapêuticos',
    description: 'Escolha os jogos ativos do catálogo que ficarão liberados.',
    fields: ['gameIds'],
  },
  {
    id: 'goal',
    title: 'Meta Semanal',
    description: 'Configure dias de prática e horário de lembrete (opcional).',
    fields: ['weeklyGoal'],
  },
  {
    id: 'summary',
    title: 'Resumo',
    description: 'Confira as informações antes de confirmar o salvamento.',
    fields: [],
  },
];

const WEEKDAY_SHORT_LABELS: Record<number, string> = {
  1: 'Seg',
  2: 'Ter',
  3: 'Qua',
  4: 'Qui',
  5: 'Sex',
  6: 'Sáb',
  7: 'Dom',
};

function generateSuggestedEmail(fullName: string): string {
  const slug = fullName
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  return slug ? `${slug}@paciente.fonogames.com` : '';
}

function generateTemporaryPassword(): string {
  return `Fono@${Math.floor(1000 + Math.random() * 9000)}`;
}

function formatBirthDatePtBr(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate || 'Não informado';
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function extractApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: unknown } | undefined;
    if (typeof data?.message === 'string' && data.message.trim().length > 0) {
      return data.message;
    }
    if (Array.isArray(data?.message) && typeof data.message[0] === 'string') {
      return data.message[0];
    }
  }
  return 'Não foi possível cadastrar o paciente neste momento. Tente novamente.';
}

export const PatientModal: React.FC<PatientModalProps> = ({
  isOpen,
  onClose,
  onCreated,
  initialPatient = null,
  onUpdated,
}) => {
  const isEditing = Boolean(initialPatient);
  const catalogQuery = useGamesCatalog();
  const createPatientMutation = useCreatePatient();
  const updatePatientMutation = useUpdatePatient();
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [emailManuallyEdited, setEmailManuallyEdited] = React.useState(false);
  const [currentStep, setCurrentStep] = React.useState(0);

  const availableGames: GameCatalogItem[] = catalogQuery.data?.items ?? [];

  const {
    register,
    handleSubmit,
    trigger,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreatePatientFormInput, unknown, CreatePatientFormInput>({
    resolver: zodResolver(CreatePatientRequestSchema),
    shouldUnregister: false,
    defaultValues: {
      name: '',
      birthDate: '',
      ageGroup: 'Escolar (6-9)',
      email: '',
      activationMethod: 'TEMPORARY_PASSWORD',
      temporaryPassword: '',
      gameIds: [],
      weeklyGoal: {
        daysOfWeek: [],
        reminderTime: null,
      },
    },
  });

  const watchedName = watch('name');
  const watchedBirthDate = watch('birthDate');
  const watchedAgeGroup = watch('ageGroup');
  const watchedEmail = watch('email');
  const watchedGameIds = watch('gameIds');
  const watchedPassword = watch('temporaryPassword');
  const watchedWeeklyGoal = watch('weeklyGoal');

  // Reseta o formulário e retorna à etapa 1 ao abrir o modal
  React.useEffect(() => {
    if (!isOpen) return;
    setSubmitError(null);
    setCurrentStep(0);

    if (initialPatient) {
      setEmailManuallyEdited(true);
      reset({
        name: initialPatient.name,
        birthDate: initialPatient.birthDate,
        ageGroup: PATIENT_AGE_GROUPS.includes(
          initialPatient.ageGroup as (typeof PATIENT_AGE_GROUPS)[number],
        )
          ? (initialPatient.ageGroup as (typeof PATIENT_AGE_GROUPS)[number])
          : inferAgeGroupFromBirthDate(initialPatient.birthDate),
        email: initialPatient.email,
        activationMethod: 'TEMPORARY_PASSWORD',
        temporaryPassword: 'TempEdit@1234',
        gameIds: initialPatient.releasedGames.map((game) => game.id),
        weeklyGoal: {
          daysOfWeek: initialPatient.weeklyGoal?.daysOfWeek ?? [],
          reminderTime: initialPatient.weeklyGoal?.reminderTime ?? null,
        },
      });
      return;
    }

    setEmailManuallyEdited(false);
    reset({
      name: '',
      birthDate: '',
      ageGroup: 'Escolar (6-9)',
      email: '',
      activationMethod: 'TEMPORARY_PASSWORD',
      temporaryPassword: generateTemporaryPassword(),
      gameIds: [],
      weeklyGoal: {
        daysOfWeek: [],
        reminderTime: null,
      },
    });
  }, [isOpen, initialPatient, reset]);

  // Sugere e-mail automaticamente enquanto o profissional não editar manualmente
  React.useEffect(() => {
    if (!isOpen || isEditing || emailManuallyEdited) {
      return;
    }
    if (watchedName.trim().length >= 3) {
      const suggested = generateSuggestedEmail(watchedName);
      if (suggested) {
        setValue('email', suggested, { shouldValidate: false });
      }
    }
  }, [isOpen, isEditing, emailManuallyEdited, watchedName, setValue]);

  // Classifica faixa etária automaticamente ao preencher a data de nascimento
  React.useEffect(() => {
    if (!isOpen || !watchedBirthDate) {
      return;
    }
    const inferred = inferAgeGroupFromBirthDate(watchedBirthDate);
    setValue('ageGroup', inferred, { shouldValidate: true });
  }, [isOpen, watchedBirthDate, setValue]);

  const toggleGame = (gameId: string) => {
    const current = watchedGameIds ?? [];
    const next = current.includes(gameId)
      ? current.filter((id) => id !== gameId)
      : [...current, gameId];
    setValue('gameIds', next, { shouldValidate: true });
  };

  const hasAvailableGames = availableGames.length > 0;
  const isSubmitting = createPatientMutation.isPending || updatePatientMutation.isPending;
  const totalSteps = WIZARD_STEPS.length;
  const activeStep = WIZARD_STEPS[currentStep] ?? WIZARD_STEPS[0]!;
  const isLastStep = currentStep === totalSteps - 1;

  const validateStep = async (stepIndex: number): Promise<boolean> => {
    const stepDef = WIZARD_STEPS[stepIndex];
    if (!stepDef || stepDef.fields.length === 0) return true;
    const fieldsToValidate =
      isEditing && stepDef.id === 'access'
        ? (['email'] as ReadonlyArray<FieldPath<CreatePatientFormInput>>)
        : stepDef.fields;
    return trigger(fieldsToValidate as FieldPath<CreatePatientFormInput>[]);
  };

  const handleNextStep = async () => {
    setSubmitError(null);
    if (activeStep.id === 'games' && (!hasAvailableGames || catalogQuery.isLoading)) {
      return;
    }
    const isValid = await validateStep(currentStep);
    if (!isValid) return;
    setCurrentStep((prev) => Math.min(prev + 1, totalSteps - 1));
  };

  const handlePrevStep = () => {
    setSubmitError(null);
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const handleStepSelect = async (targetIndex: number) => {
    if (isSubmitting || targetIndex === currentStep) return;
    setSubmitError(null);

    if (targetIndex < currentStep || isEditing) {
      setCurrentStep(targetIndex);
      return;
    }

    for (let index = currentStep; index < targetIndex; index += 1) {
      const stepDef = WIZARD_STEPS[index];
      if (stepDef?.id === 'games' && (!hasAvailableGames || catalogQuery.isLoading)) {
        return;
      }
      const isValid = await validateStep(index);
      if (!isValid) {
        setCurrentStep(index);
        return;
      }
    }

    setCurrentStep(targetIndex);
  };

  const handleFormKeyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    if (event.key !== 'Enter' || isLastStep) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'BUTTON' || target.tagName === 'TEXTAREA')) {
      return;
    }
    event.preventDefault();
    void handleNextStep();
  };

  const onSubmit = async (data: CreatePatientFormInput) => {
    if (!isLastStep) {
      await handleNextStep();
      return;
    }

    setSubmitError(null);
    try {
      if (initialPatient) {
        const parsedUpdate = UpdatePatientRequestSchema.parse({
          name: data.name,
          birthDate: data.birthDate,
          ageGroup: data.ageGroup,
          gameIds: data.gameIds,
          weeklyGoal: data.weeklyGoal,
        });
        const result = await updatePatientMutation.mutateAsync({
          patientId: initialPatient.id,
          data: parsedUpdate,
        });
        toast.success(`Dados de "${result.patient.name}" atualizados com sucesso!`);
        onUpdated?.(result.patient);
        onClose();
        return;
      }

      const parsedCreate: CreatePatientRequest = CreatePatientRequestSchema.parse(data);
      const result = await createPatientMutation.mutateAsync(parsedCreate);
      toast.success(
        `Paciente "${result.patient.name}" cadastrado com sucesso! Acesso liberado para ${result.patient.email}.`,
      );
      onCreated?.(result.patient);
      onClose();
    } catch (error) {
      setSubmitError(extractApiErrorMessage(error));
    }
  };

  if (!isOpen) {
    return null;
  }

  const selectedGames = availableGames.filter((game) => watchedGameIds.includes(game.id));
  const selectedWeekdays = [...new Set(watchedWeeklyGoal?.daysOfWeek ?? [])].sort((a, b) => a - b);
  const progressPercent = Math.round(((currentStep + 1) / totalSteps) * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="patient-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/45 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="bg-card border border-border w-full max-w-4xl max-h-[92vh] rounded-3xl shadow-2xl grid grid-cols-1 md:grid-cols-[1fr_272px] min-h-[540px] overflow-hidden">
        {/* COLUNA ESQUERDA: Conteúdo da etapa ativa */}
        <div className="flex flex-col min-h-0 bg-card">
          {/* Cabeçalho da etapa */}
          <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-border/60 flex items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-primary">
                Etapa {currentStep + 1} de {totalSteps}
              </span>
              <h2
                id="patient-modal-title"
                className="text-lg sm:text-xl font-extrabold tracking-tight text-foreground"
              >
                {activeStep.title}
              </h2>
              <p className="text-xs text-muted-foreground">{activeStep.description}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="md:hidden p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-background transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Fechar modal"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Stepper compacto horizontal para mobile */}
          <div className="md:hidden px-6 pt-3 pb-1 flex items-center gap-2 border-b border-border/50 bg-accent/40">
            {WIZARD_STEPS.map((step, index) => {
              const isCompleted = index < currentStep;
              const isCurrent = index === currentStep;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => void handleStepSelect(index)}
                  aria-label={`Ir para ${step.title}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  className="flex flex-1 flex-col items-center gap-1 pb-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
                >
                  <span
                    className={cn(
                      'inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors',
                      isCompleted || isCurrent
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-card border border-border text-muted-foreground',
                      isCurrent && 'ring-4 ring-primary/20',
                    )}
                  >
                    {isCompleted ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : index + 1}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Corpo do formulário */}
          <form
            id="create-patient-form"
            onSubmit={handleSubmit(onSubmit)}
            onKeyDown={handleFormKeyDown}
            noValidate
            className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-5"
          >
            {submitError && (
              <Alert variant="destructive">
                <AlertDescription>{submitError}</AlertDescription>
              </Alert>
            )}

            {/* ETAPA 1: Dados Pessoais */}
            {activeStep.id === 'personal' && (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="patient-name"
                    className="block text-xs font-semibold text-foreground mb-1.5"
                  >
                    Nome Completo *
                  </label>
                  <input
                    id="patient-name"
                    type="text"
                    {...register('name')}
                    placeholder="Ex: Pedro Henrique de Souza"
                    aria-invalid={Boolean(errors.name)}
                    className="w-full h-11 px-3.5 text-sm rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground"
                  />
                  {errors.name && (
                    <p className="text-[11px] text-destructive mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="patient-birth-date"
                      className="block text-xs font-semibold text-foreground mb-1.5"
                    >
                      Data de Nascimento *
                    </label>
                    <input
                      id="patient-birth-date"
                      type="date"
                      {...register('birthDate')}
                      aria-invalid={Boolean(errors.birthDate)}
                      className="w-full h-11 px-3.5 text-sm rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground"
                    />
                    {errors.birthDate && (
                      <p className="text-[11px] text-destructive mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {errors.birthDate.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="patient-age-group"
                      className="block text-xs font-semibold text-foreground mb-1.5"
                    >
                      Faixa Etária (Automática)
                    </label>
                    <select
                      id="patient-age-group"
                      {...register('ageGroup')}
                      aria-invalid={Boolean(errors.ageGroup)}
                      className="w-full h-11 px-3.5 text-sm rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-medium"
                    >
                      {PATIENT_AGE_GROUPS.map((group) => (
                        <option key={group} value={group}>
                          {group}
                        </option>
                      ))}
                    </select>
                    {errors.ageGroup && (
                      <p className="text-[11px] text-destructive mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {errors.ageGroup.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ETAPA 2: Credenciais de Acesso */}
            {activeStep.id === 'access' && (
              <div className="space-y-4">
                <p className="text-xs text-muted-foreground leading-relaxed rounded-xl bg-background border border-border/70 p-3.5">
                  {isEditing
                    ? 'O e-mail de acesso é vinculado à conta do paciente e não pode ser alterado por aqui.'
                    : 'O paciente ou responsável utilizará estas credenciais para fazer login na web ou no aplicativo. Uma troca de senha será solicitada no primeiro acesso.'}
                </p>

                <div>
                  <label
                    htmlFor="patient-email"
                    className="block text-xs font-semibold text-foreground mb-1.5"
                  >
                    E-mail de Acesso *
                  </label>
                  <div className="relative flex items-center">
                    <Mail
                      className="w-4 h-4 text-muted-foreground absolute left-3.5 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="patient-email"
                      type="email"
                      disabled={isEditing}
                      {...register('email', {
                        onChange: () => setEmailManuallyEdited(true),
                      })}
                      placeholder="paciente@paciente.fonogames.com"
                      aria-invalid={Boolean(errors.email)}
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-mono text-xs disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                  </div>
                  {errors.email && (
                    <p className="text-[11px] text-destructive mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {errors.email.message}
                    </p>
                  )}
                </div>

                {!isEditing && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="patient-temp-password"
                        className="block text-xs font-semibold text-foreground"
                      >
                        Senha Temporária de Acesso *
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setValue('temporaryPassword', generateTemporaryPassword(), {
                            shouldValidate: true,
                          })
                        }
                        className="text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                      >
                        Gerar outra
                      </button>
                    </div>
                    <input
                      id="patient-temp-password"
                      type="text"
                      {...register('temporaryPassword')}
                      placeholder="Mínimo 8 caracteres (Aa)"
                      aria-invalid={Boolean(errors.temporaryPassword)}
                      className="w-full h-11 px-3.5 rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-mono text-xs"
                    />
                    {errors.temporaryPassword ? (
                      <p className="text-[11px] text-destructive mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {errors.temporaryPassword.message}
                      </p>
                    ) : (
                      watchedPassword && (
                        <p className="text-[11px] text-muted-foreground mt-1.5">
                          Anote ou compartilhe esta senha com o responsável pelo paciente.
                        </p>
                      )
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ETAPA 3: Jogos Terapêuticos */}
            {activeStep.id === 'games' && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    Apenas jogos reais e ativos do catálogo oficial são exibidos abaixo.
                  </p>
                  <span className="shrink-0 text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                    {watchedGameIds.length} selecionado(s)
                  </span>
                </div>

                {errors.gameIds && (
                  <p className="text-[11px] text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {errors.gameIds.message}
                  </p>
                )}

                {catalogQuery.isLoading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1" aria-busy="true">
                    <Skeleton className="h-24 w-full rounded-xl" />
                    <Skeleton className="h-24 w-full rounded-xl" />
                  </div>
                ) : catalogQuery.isError ? (
                  <Alert variant="destructive">
                    <AlertDescription className="flex flex-wrap items-center justify-between gap-3 w-full">
                      <span>Não foi possível carregar os jogos disponíveis do catálogo.</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void catalogQuery.refetch()}
                      >
                        <RotateCcw className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                        Tentar novamente
                      </Button>
                    </AlertDescription>
                  </Alert>
                ) : !hasAvailableGames ? (
                  <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-background p-8 text-center">
                    <Gamepad2 className="w-8 h-8 text-muted-foreground" aria-hidden="true" />
                    <p className="text-sm font-bold text-foreground">
                      Nenhum jogo ativo disponível no catálogo
                    </p>
                    <p className="text-xs text-muted-foreground max-w-md">
                      É necessário ter ao menos um jogo ativo cadastrado na plataforma para liberar
                      no plano terapêutico inicial do paciente.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {availableGames.map((game) => {
                      const isSelected = watchedGameIds.includes(game.id);
                      return (
                        <button
                          key={game.id}
                          type="button"
                          role="checkbox"
                          aria-checked={isSelected}
                          onClick={() => toggleGame(game.id)}
                          className={cn(
                            'p-3.5 rounded-2xl border text-left transition-all flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                            isSelected
                              ? 'bg-primary/10 border-primary shadow-xs'
                              : 'bg-background/60 border-border hover:border-primary/40',
                          )}
                        >
                          <div
                            className={cn(
                              'w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-colors',
                              isSelected
                                ? 'bg-primary text-primary-foreground'
                                : 'border border-border bg-card text-transparent',
                            )}
                          >
                            <Check className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1.5">
                              <h4 className="text-xs font-bold text-foreground truncate">
                                {game.name}
                              </h4>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-card border border-border text-muted-foreground shrink-0 font-medium">
                                {MECHANIC_LABELS[game.mechanicType]}
                              </span>
                            </div>
                            <p className="text-[11px] text-primary font-semibold mt-0.5">
                              {game.categoryLabel} • {game.levelsCount}{' '}
                              {game.levelsCount === 1 ? 'nível' : 'níveis'}
                            </p>
                            {game.description && (
                              <p className="text-[11px] text-muted-foreground line-clamp-2 mt-1">
                                {game.description}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ETAPA 4: Meta Semanal */}
            {activeStep.id === 'goal' && (
              <WeeklyGoalFields
                daysOfWeek={watchedWeeklyGoal?.daysOfWeek ?? []}
                reminderTime={watchedWeeklyGoal?.reminderTime ?? null}
                onChange={(next) => setValue('weeklyGoal', next, { shouldValidate: true })}
                errorMessage={
                  errors.weeklyGoal?.reminderTime?.message ??
                  errors.weeklyGoal?.daysOfWeek?.message ??
                  errors.weeklyGoal?.message
                }
              />
            )}

            {/* ETAPA 5: Resumo */}
            {activeStep.id === 'summary' && (
              <div className="space-y-3.5">
                <section className="rounded-2xl border border-border bg-background/70 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      Dados Pessoais
                    </h3>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(0)}
                      className="text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                    >
                      Editar
                    </button>
                  </div>
                  <p className="text-sm font-bold text-foreground">
                    {watchedName || 'Não informado'}
                  </p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {formatBirthDatePtBr(watchedBirthDate)} •{' '}
                    {watchedBirthDate ? formatPatientAgeLabel(watchedBirthDate) : '—'} •{' '}
                    {watchedAgeGroup}
                  </p>
                </section>

                <section className="rounded-2xl border border-border bg-background/70 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      Credenciais de Acesso
                    </h3>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                    >
                      Editar
                    </button>
                  </div>
                  <p className="font-mono text-xs text-foreground break-all">
                    {watchedEmail || 'Não informado'}
                  </p>
                  {!isEditing && (
                    <p className="text-xs text-muted-foreground">
                      Senha temporária:{' '}
                      <span className="font-mono font-semibold text-foreground">
                        {watchedPassword}
                      </span>
                    </p>
                  )}
                </section>

                <section className="rounded-2xl border border-border bg-background/70 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                      <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Jogos Terapêuticos ({selectedGames.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                    >
                      Editar
                    </button>
                  </div>
                  {selectedGames.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Nenhum jogo selecionado.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedGames.map((game) => (
                        <span
                          key={game.id}
                          className="inline-flex items-center rounded-full bg-card border border-border px-2.5 py-1 text-xs font-medium text-foreground"
                        >
                          {game.name}
                        </span>
                      ))}
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-border bg-background/70 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                      Meta Semanal
                    </h3>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(3)}
                      className="text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                    >
                      Editar
                    </button>
                  </div>
                  {selectedWeekdays.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Sem meta semanal configurada.</p>
                  ) : (
                    <p className="text-xs text-foreground">
                      <span className="font-bold">{selectedWeekdays.length}x por semana</span> (
                      {selectedWeekdays.map((d) => WEEKDAY_SHORT_LABELS[d]).join(', ')})
                      {watchedWeeklyGoal?.reminderTime
                        ? ` às ${watchedWeeklyGoal.reminderTime} (${DEFAULT_WEEKLY_GOAL_TIMEZONE_LABEL})`
                        : ''}
                    </p>
                  )}
                </section>
              </div>
            )}
          </form>

          {/* Rodapé fixo de navegação */}
          <div className="px-6 sm:px-8 py-4 border-t border-border/70 bg-card flex items-center justify-between gap-3">
            {currentStep === 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                disabled={isSubmitting}
                className="rounded-full px-5 h-10"
              >
                Cancelar
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handlePrevStep}
                disabled={isSubmitting}
                className="rounded-full px-5 h-10 inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Voltar</span>
              </Button>
            )}

            {isLastStep ? (
              <Button
                type="submit"
                form="create-patient-form"
                variant="gamified"
                size="sm"
                disabled={isSubmitting || catalogQuery.isLoading || !hasAvailableGames}
                className="rounded-full px-6 h-10 flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Salvando...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {isEditing ? 'Salvar alterações' : 'Salvar Paciente & Liberar Jogos'}
                    </span>
                  </>
                )}
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => void handleNextStep()}
                disabled={
                  isSubmitting ||
                  (activeStep.id === 'games' && (catalogQuery.isLoading || !hasAvailableGames))
                }
                className="rounded-full bg-primary hover:bg-primary-hover text-primary-foreground px-6 h-10 font-semibold inline-flex items-center gap-2 shadow-sm"
              >
                <span>Próximo</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>

        {/* COLUNA DIREITA: Lateral de tópicos e progresso */}
        <aside className="hidden md:flex flex-col justify-between bg-accent/60 border-l border-border/80 p-6">
          <div className="space-y-7">
            {/* Topo da lateral: marca + botão fechar */}
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-2.5">
                <TeraLogoMark className="h-8 w-8" />
                <p className="text-lg font-extrabold tracking-tight text-foreground leading-snug">
                  {isEditing ? 'Editar paciente' : 'Cadastrar paciente'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-card/80 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Fechar modal"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Stepper vertical */}
            <ol aria-label="Etapas do cadastro" className="space-y-0">
              {WIZARD_STEPS.map((step, index) => {
                const isCompleted = index < currentStep;
                const isCurrent = index === currentStep;
                const isLastItem = index === totalSteps - 1;

                return (
                  <li key={step.id} className="relative flex gap-3.5">
                    {/* Coluna do círculo + linha vertical */}
                    <div className="flex flex-col items-center">
                      <button
                        type="button"
                        onClick={() => void handleStepSelect(index)}
                        aria-current={isCurrent ? 'step' : undefined}
                        aria-label={`Etapa ${index + 1}: ${step.title}`}
                        className={cn(
                          'relative z-10 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          isCompleted
                            ? 'bg-primary text-primary-foreground shadow-xs'
                            : isCurrent
                              ? 'bg-primary text-primary-foreground ring-4 ring-primary/20 shadow-xs'
                              : 'bg-card border border-border text-muted-foreground',
                        )}
                      >
                        {isCompleted ? (
                          <Check className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          index + 1
                        )}
                      </button>
                      {!isLastItem && (
                        <span
                          aria-hidden="true"
                          className={cn(
                            'my-1 w-0.5 flex-1 min-h-[26px] rounded-full transition-colors',
                            isCompleted ? 'bg-primary' : 'bg-border',
                          )}
                        />
                      )}
                    </div>

                    {/* Rótulo do tópico */}
                    <button
                      type="button"
                      onClick={() => void handleStepSelect(index)}
                      className={cn(
                        'pt-1 pb-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md',
                        isLastItem && 'pb-1',
                      )}
                    >
                      <span
                        className={cn(
                          'block text-sm leading-tight',
                          isCurrent
                            ? 'font-bold text-foreground'
                            : isCompleted
                              ? 'font-semibold text-foreground/90 hover:text-primary'
                              : 'font-medium text-muted-foreground hover:text-foreground/80',
                        )}
                      >
                        {step.title}
                      </span>
                      {isCurrent && (
                        <span className="mt-0.5 block text-[11px] font-medium text-primary">
                          Etapa atual
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Indicador de progresso na base da lateral */}
          <div className="space-y-2 pt-4 border-t border-border/70">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-muted-foreground">
                Etapa {currentStep + 1} de {totalSteps}
              </span>
              <span className="text-primary tabular-nums">{progressPercent}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
