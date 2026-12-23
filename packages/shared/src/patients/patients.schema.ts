import { z } from 'zod';
import {
  NormalizedEmailSchema,
  PasswordSchema,
  SanitizedNameSchema,
} from '../auth/auth.schema';
import {
  GameMechanicTypeSchema,
  TherapeuticPlanStatusSchema,
} from '../games/games.enums';
import {
  WeeklyGoalInputSchema,
  WeeklyGoalProgressSchema,
} from '../notifications/notifications.schema';

export const PATIENT_AGE_GROUPS = [
  'Infantil I (3-5)',
  'Escolar (6-9)',
  'Juvenil (10-14)',
  'Adolescente/Adulto (15+)',
] as const;

export const PatientAgeGroupSchema = z.enum(PATIENT_AGE_GROUPS, {
  errorMap: () => ({ message: 'Selecione uma faixa etária válida.' }),
});
export type PatientAgeGroup = z.infer<typeof PatientAgeGroupSchema>;

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidNotFutureDate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (year < 1900) {
    return false;
  }

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return false;
  }

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return parsed.getTime() <= todayUtc;
}

export const PatientBirthDateSchema = z
  .string({ required_error: 'Informe a data de nascimento do paciente.' })
  .trim()
  .refine(
    isValidNotFutureDate,
    'Informe uma data de nascimento válida (não pode ser futura).',
  );

export const CreatePatientRequestSchema = z.object({
  name: SanitizedNameSchema,
  birthDate: PatientBirthDateSchema,
  ageGroup: PatientAgeGroupSchema,
  email: NormalizedEmailSchema,
  temporaryPassword: PasswordSchema,
  gameIds: z
    .array(z.string().uuid('Identificador de jogo inválido.'))
    .min(1, 'Selecione pelo menos um jogo disponível para liberar no plano terapêutico.')
    .transform((ids) => Array.from(new Set(ids))),
  weeklyGoal: WeeklyGoalInputSchema.optional(),
});
export type CreatePatientRequest = z.infer<typeof CreatePatientRequestSchema>;
export type CreatePatientFormInput = z.input<typeof CreatePatientRequestSchema>;

export const PatientReleasedGameSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(150),
  categoryLabel: z.string().trim().min(1).max(100),
  mechanicType: GameMechanicTypeSchema,
  levelsCount: z.number().int().min(0),
});
export type PatientReleasedGame = z.infer<typeof PatientReleasedGameSchema>;

export const PatientSummarySchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  email: NormalizedEmailSchema,
  birthDate: z.string().regex(ISO_DATE_REGEX),
  ageGroup: z.string().trim().min(1).max(50),
  activePlanId: z.string().uuid().nullable(),
  activePlanStatus: TherapeuticPlanStatusSchema.nullable(),
  lastLoginAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  releasedGames: z.array(PatientReleasedGameSchema),
  weeklyGoal: WeeklyGoalProgressSchema,
});
export type PatientSummary = z.infer<typeof PatientSummarySchema>;

export const PatientsListResponseSchema = z.object({
  items: z.array(PatientSummarySchema),
});
export type PatientsListResponse = z.infer<typeof PatientsListResponseSchema>;

export const CreatePatientResponseSchema = z.object({
  patient: PatientSummarySchema,
});
export type CreatePatientResponse = z.infer<typeof CreatePatientResponseSchema>;

export const UpdatePatientRequestSchema = z.object({
  name: SanitizedNameSchema,
  birthDate: PatientBirthDateSchema,
  ageGroup: PatientAgeGroupSchema,
  gameIds: z
    .array(z.string().uuid('Identificador de jogo inválido.'))
    .min(1, 'Selecione pelo menos um jogo disponível para liberar no plano terapêutico.')
    .transform((ids) => Array.from(new Set(ids))),
  weeklyGoal: WeeklyGoalInputSchema.optional(),
});
export type UpdatePatientRequest = z.infer<typeof UpdatePatientRequestSchema>;
export type UpdatePatientFormInput = z.input<typeof UpdatePatientRequestSchema>;

export const UpdatePatientResponseSchema = z.object({
  patient: PatientSummarySchema,
});
export type UpdatePatientResponse = z.infer<typeof UpdatePatientResponseSchema>;
