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

export const PATIENT_ACTIVATION_METHODS = ['INVITE', 'TEMPORARY_PASSWORD'] as const;
export const PatientActivationMethodSchema = z.enum(PATIENT_ACTIVATION_METHODS);
export type PatientActivationMethod = z.infer<typeof PatientActivationMethodSchema>;

export const PATIENT_ACTIVATION_STATUSES = [
  'PENDING_CONFIRMATION',
  'INVITE_PENDING',
  'ACTIVE',
] as const;
export const PatientActivationStatusSchema = z.enum(PATIENT_ACTIVATION_STATUSES);
export type PatientActivationStatus = z.infer<typeof PatientActivationStatusSchema>;

export const PATIENT_CREATION_SOURCES = ['PANEL', 'AI'] as const;
export const PatientCreationSourceSchema = z.enum(PATIENT_CREATION_SOURCES);
export type PatientCreationSource = z.infer<typeof PatientCreationSourceSchema>;

export const PATIENT_INVITE_DISPLAY_STATUSES = [
  'SENT',
  'SEND_FAILED',
  'EXPIRED',
  'ACCEPTED',
] as const;
export const PatientInviteDisplayStatusSchema = z.enum(PATIENT_INVITE_DISPLAY_STATUSES);
export type PatientInviteDisplayStatus = z.infer<typeof PatientInviteDisplayStatusSchema>;

export const PatientLatestInviteSchema = z.object({
  status: PatientInviteDisplayStatusSchema,
  sentAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
});
export type PatientLatestInvite = z.infer<typeof PatientLatestInviteSchema>;

export const CreatePatientRequestSchema = z
  .object({
    name: SanitizedNameSchema,
    birthDate: PatientBirthDateSchema,
    ageGroup: PatientAgeGroupSchema,
    email: NormalizedEmailSchema,
    activationMethod: PatientActivationMethodSchema.default('INVITE'),
    temporaryPassword: PasswordSchema.optional(),
    gameIds: z
      .array(z.string().uuid('Identificador de jogo inválido.'))
      .min(1, 'Selecione pelo menos um jogo disponível para liberar no plano terapêutico.')
      .transform((ids) => Array.from(new Set(ids))),
    weeklyGoal: WeeklyGoalInputSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.activationMethod === 'TEMPORARY_PASSWORD' && !data.temporaryPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['temporaryPassword'],
        message: 'Informe uma senha temporária quando o modo de ativação for senha temporária.',
      });
    }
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
  activationStatus: PatientActivationStatusSchema.default('ACTIVE'),
  creationSource: PatientCreationSourceSchema.default('PANEL'),
  latestInvite: PatientLatestInviteSchema.nullable().default(null),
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

export const ConfirmPatientInviteRequestSchema = z.object({
  email: NormalizedEmailSchema.optional(),
});
export type ConfirmPatientInviteRequest = z.infer<
  typeof ConfirmPatientInviteRequestSchema
>;

export const PatientInviteActionResponseSchema = z.object({
  patient: PatientSummarySchema,
  inviteSent: z.boolean(),
});
export type PatientInviteActionResponse = z.infer<
  typeof PatientInviteActionResponseSchema
>;

export const ValidatePatientInviteResponseSchema = z.discriminatedUnion('valid', [
  z.object({
    valid: z.literal(true),
    patientFirstName: z.string(),
    professionalName: z.string(),
    expiresAt: z.string().datetime(),
  }),
  z.object({
    valid: z.literal(false),
    reason: z.enum(['EXPIRED', 'ALREADY_USED', 'SUPERSEDED', 'INVALID']),
  }),
]);
export type ValidatePatientInviteResponse = z.infer<
  typeof ValidatePatientInviteResponseSchema
>;

export const AcceptPatientInviteRequestSchema = z.object({
  token: z.string().trim().min(16, 'Token de convite inválido.').max(256),
  password: PasswordSchema,
});
export type AcceptPatientInviteRequest = z.infer<typeof AcceptPatientInviteRequestSchema>;

export const AcceptPatientInviteResponseSchema = z.object({
  activated: z.literal(true),
  email: NormalizedEmailSchema,
});
export type AcceptPatientInviteResponse = z.infer<
  typeof AcceptPatientInviteResponseSchema
>;
