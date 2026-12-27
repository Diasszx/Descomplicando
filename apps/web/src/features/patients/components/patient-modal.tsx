import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import { toast } from 'sonner';
import {
  AlertCircle,
  Check,
  Gamepad2,
  Loader2,
  Mail,
  RotateCcw,
  UserPlus,
  X,
} from 'lucide-react';
import {
  CreatePatientRequestSchema,
  PATIENT_AGE_GROUPS,
  UpdatePatientRequestSchema,
  type CreatePatientFormInput,
  type CreatePatientRequest,
  type GameCatalogItem,
  type PatientSummary,
} from '@fono/shared';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useGamesCatalog } from '@/features/games/hooks/use-games-catalog';
import { useCreatePatient } from '../hooks/use-create-patient';
import { useUpdatePatient } from '../hooks/use-update-patient';
import { inferAgeGroupFromBirthDate, MECHANIC_LABELS } from '../types';
import { WeeklyGoalFields } from './weekly-goal-fields';

export interface PatientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (patient: PatientSummary) => void;
  initialPatient?: PatientSummary | null | undefined;
  onUpdated?: ((patient: PatientSummary) => void) | undefined;
}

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

  const availableGames: GameCatalogItem[] = catalogQuery.data?.items ?? [];

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreatePatientFormInput, unknown, CreatePatientFormInput>({
    resolver: zodResolver(CreatePatientRequestSchema),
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
  const watchedGameIds = watch('gameIds');
  const watchedPassword = watch('temporaryPassword');
  const watchedWeeklyGoal = watch('weeklyGoal');

  // Reseta o formulário ao abrir/fechar o modal (criação ou edição)
  React.useEffect(() => {
    if (!isOpen) return;
    setSubmitError(null);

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

  const onSubmit = async (data: CreatePatientFormInput) => {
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

  const hasAvailableGames = availableGames.length > 0;
  const isSubmitting = createPatientMutation.isPending || updatePatientMutation.isPending;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="patient-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/40 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="bg-background border border-border w-full max-w-3xl max-h-[92vh] rounded-2xl shadow-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border bg-card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <UserPlus className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="patient-modal-title" className="text-base font-bold text-foreground">
                {isEditing ? 'Editar Paciente' : 'Cadastrar Novo Paciente & Prescrição'}
              </h2>
              <p className="text-xs text-muted-foreground">
                {isEditing
                  ? 'Atualize os dados cadastrais e os jogos liberados no plano terapêutico.'
                  : 'Crie a conta de acesso do paciente e libere apenas os jogos ativos do catálogo.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-background transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Fechar modal"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form
          id="create-patient-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex-1 overflow-y-auto p-6 space-y-6"
        >
          {submitError && (
            <Alert variant="destructive">
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          )}

          {/* Seção 1: Dados Pessoais */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
              Dados Pessoais
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label
                  htmlFor="patient-name"
                  className="block text-xs font-semibold text-foreground mb-1"
                >
                  Nome Completo *
                </label>
                <input
                  id="patient-name"
                  type="text"
                  {...register('name')}
                  placeholder="Ex: Pedro Henrique de Souza"
                  aria-invalid={Boolean(errors.name)}
                  className="w-full h-10 px-3 text-sm rounded-xl bg-card-patient border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground"
                />
                {errors.name && (
                  <p className="text-[11px] text-destructive mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="patient-birth-date"
                  className="block text-xs font-semibold text-foreground mb-1"
                >
                  Data de Nascimento *
                </label>
                <input
                  id="patient-birth-date"
                  type="date"
                  {...register('birthDate')}
                  aria-invalid={Boolean(errors.birthDate)}
                  className="w-full h-10 px-3 text-sm rounded-xl bg-card-patient border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground"
                />
                {errors.birthDate && (
                  <p className="text-[11px] text-destructive mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    {errors.birthDate.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="patient-age-group"
                  className="block text-xs font-semibold text-foreground mb-1"
                >
                  Faixa Etária (Classificação Automática)
                </label>
                <select
                  id="patient-age-group"
                  {...register('ageGroup')}
                  aria-invalid={Boolean(errors.ageGroup)}
                  className="w-full h-10 px-3 text-sm rounded-xl bg-card border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-medium"
                >
                  {PATIENT_AGE_GROUPS.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
                {errors.ageGroup && (
                  <p className="text-[11px] text-destructive mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    {errors.ageGroup.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Seção 2: Credenciais de Acesso para Casa */}
          <div className="p-4 rounded-xl bg-card border border-border space-y-3">
            <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
              Credenciais de Acesso do Paciente
            </h3>
            <p className="text-[11px] text-muted-foreground">
              {isEditing
                ? 'O e-mail de acesso é vinculado à conta do paciente e não pode ser alterado por aqui.'
                : 'O paciente ou responsável utilizará estas credenciais para fazer login na web ou no aplicativo. Uma troca de senha será solicitada no primeiro acesso.'}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className={isEditing ? 'md:col-span-2' : undefined}>
                <label
                  htmlFor="patient-email"
                  className="block text-xs font-semibold text-foreground mb-1"
                >
                  E-mail de Acesso *
                </label>
                <div className="relative flex items-center">
                  <Mail
                    className="w-4 h-4 text-muted-foreground absolute left-3 pointer-events-none"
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
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-card-patient border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-mono text-xs disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>
                {errors.email && (
                  <p className="text-[11px] text-destructive mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    {errors.email.message}
                  </p>
                )}
              </div>

              {!isEditing && (
                <div>
                  <div className="flex items-center justify-between mb-1">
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
                      className="text-[11px] font-semibold text-primary hover:underline"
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
                    className="w-full h-10 px-3 rounded-xl bg-card-patient border border-border focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground font-mono text-xs"
                  />
                  {errors.temporaryPassword ? (
                    <p className="text-[11px] text-destructive mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                      {errors.temporaryPassword.message}
                    </p>
                  ) : (
                    watchedPassword && (
                      <p className="text-[10px] text-muted-foreground mt-1">
                        Anote ou compartilhe esta senha com o responsável pelo paciente.
                      </p>
                    )
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Seção 3: Jogos Reais Liberados no Plano Terapêutico */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                Jogos Liberados no Plano Terapêutico *
              </h3>
              <span className="text-xs text-muted-foreground font-semibold">
                {watchedGameIds.length} selecionado(s)
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Apenas jogos reais e ativos do catálogo oficial são exibidos abaixo.
            </p>

            {errors.gameIds && (
              <p className="text-[11px] text-destructive flex items-center gap-1">
                <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                {errors.gameIds.message}
              </p>
            )}

            {catalogQuery.isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1" aria-busy="true">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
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
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-6 text-center">
                <Gamepad2 className="w-7 h-7 text-muted-foreground" aria-hidden="true" />
                <p className="text-xs font-bold text-foreground">
                  Nenhum jogo ativo disponível no catálogo
                </p>
                <p className="text-[11px] text-muted-foreground max-w-md">
                  É necessário ter ao menos um jogo ativo cadastrado na plataforma para liberar no
                  plano terapêutico inicial do paciente.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {availableGames.map((game) => {
                  const isSelected = watchedGameIds.includes(game.id);
                  return (
                    <button
                      key={game.id}
                      type="button"
                      role="checkbox"
                      aria-checked={isSelected}
                      onClick={() => toggleGame(game.id)}
                      className={`p-3 rounded-xl border text-left transition-all flex items-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        isSelected
                          ? 'bg-primary/10 border-primary shadow-xs'
                          : 'bg-card border-border hover:border-primary/40'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                          isSelected
                            ? 'bg-primary text-primary-foreground'
                            : 'border border-border bg-card-patient text-transparent'
                        }`}
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5">
                          <h4 className="text-xs font-bold text-foreground truncate">
                            {game.name}
                          </h4>
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-background border border-border text-muted-foreground shrink-0 font-medium">
                            {MECHANIC_LABELS[game.mechanicType]}
                          </span>
                        </div>
                        <p className="text-[11px] text-primary-hover font-semibold mt-0.5">
                          {game.categoryLabel} • {game.levelsCount}{' '}
                          {game.levelsCount === 1 ? 'nível' : 'níveis'}
                        </p>
                        {game.description && (
                          <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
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

          {/* Seção 4: Meta Semanal & Lembretes no Android */}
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
        </form>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border bg-card flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="create-patient-form"
            variant="gamified"
            size="sm"
            disabled={isSubmitting || catalogQuery.isLoading || !hasAvailableGames}
            className="rounded-xl px-5 flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Salvando...</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                <span>{isEditing ? 'Salvar alterações' : 'Salvar Paciente & Liberar Jogos'}</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};
