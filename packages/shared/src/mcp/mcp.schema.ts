import { z } from 'zod';
import { NormalizedEmailSchema, SanitizedNameSchema } from '../auth/auth.schema';
import {
  GameMechanicTypeSchema,
  GameSessionOriginSchema,
  GameSessionStatusSchema,
  TherapeuticPlanStatusSchema,
} from '../games/games.enums';
import { WeeklyGoalInputSchema } from '../notifications/notifications.schema';
import { OAuthScopeStringSchema } from '../oauth/oauth.schema';
import {
  PatientAgeGroupSchema,
  PatientBirthDateSchema,
} from '../patients/patients.schema';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const McpIsoDateSchema = z
  .string()
  .trim()
  .regex(ISO_DATE_REGEX, 'Data deve estar no formato YYYY-MM-DD.');

export const MCP_ERROR_CODES = [
  'WRITE_SCOPE_REQUIRED',
  'ROLE_NOT_ALLOWED',
  'PATIENT_NOT_FOUND',
  'GAME_NOT_FOUND',
  'EMAIL_ALREADY_REGISTERED',
  'PATIENT_CREATE_RATE_LIMIT',
  'VALIDATION_ERROR',
] as const;
export const McpErrorCodeSchema = z.enum(MCP_ERROR_CODES);
export type McpErrorCode = z.infer<typeof McpErrorCodeSchema>;

export const McpPaginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(50).default(20),
});

export function assertMaxDateRangeDays(
  fromDate?: string,
  toDate?: string,
  maxDays = 366,
): boolean {
  if (!fromDate || !toDate) {
    return true;
  }
  const start = Date.parse(`${fromDate}T00:00:00.000Z`);
  const end = Date.parse(`${toDate}T00:00:00.000Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    return false;
  }
  const diffDays = (end - start) / (1000 * 60 * 60 * 24);
  return diffDays <= maxDays;
}

// --- Grupo 1: Comuns ---
export const McpMeuPerfilOutputSchema = z.object({
  displayName: z.string(),
  role: z.enum(['PROFISSIONAL', 'PACIENTE', 'AUTONOMO']),
  grantedScopes: z.array(OAuthScopeStringSchema),
  connectionExpiresAt: z.string().datetime(),
});
export type McpMeuPerfilOutput = z.infer<typeof McpMeuPerfilOutputSchema>;

export const McpListarJogosInputSchema = McpPaginationSchema.extend({
  areaId: z.string().uuid().optional(),
  skillId: z.string().uuid().optional(),
  mechanicType: GameMechanicTypeSchema.optional(),
});
export type McpListarJogosInput = z.infer<typeof McpListarJogosInputSchema>;

export const McpDetalharJogoInputSchema = z.object({
  slugOrId: z.string().trim().min(1).max(120),
});
export type McpDetalharJogoInput = z.infer<typeof McpDetalharJogoInputSchema>;

// --- Grupo 2: Profissional Leitura ---
export const McpBuscarPacientesInputSchema = McpPaginationSchema.extend({
  query: z.string().trim().max(120).optional(),
  activationStatus: z
    .enum(['PENDING_CONFIRMATION', 'INVITE_PENDING', 'ACTIVE'])
    .optional(),
});
export type McpBuscarPacientesInput = z.infer<typeof McpBuscarPacientesInputSchema>;

export const McpPatientIdInputSchema = z.object({
  patientId: z.string().uuid(),
});
export type McpPatientIdInput = z.infer<typeof McpPatientIdInputSchema>;

export const McpHistoricoSessoesPacienteInputSchema = McpPaginationSchema.extend({
  patientId: z.string().uuid(),
  fromDate: McpIsoDateSchema.optional(),
  toDate: McpIsoDateSchema.optional(),
  gameId: z.string().uuid().optional(),
  origin: GameSessionOriginSchema.optional(),
}).refine((data) => assertMaxDateRangeDays(data.fromDate, data.toDate), {
  message: 'Período inválido ou superior a 366 dias.',
});
export type McpHistoricoSessoesPacienteInput = z.infer<
  typeof McpHistoricoSessoesPacienteInputSchema
>;

export const McpMetricasDesempenhoPacienteInputSchema = z
  .object({
    patientId: z.string().uuid(),
    fromDate: McpIsoDateSchema.optional(),
    toDate: McpIsoDateSchema.optional(),
    gameId: z.string().uuid().optional(),
  })
  .refine((data) => assertMaxDateRangeDays(data.fromDate, data.toDate), {
    message: 'Período inválido ou superior a 366 dias.',
  });
export type McpMetricasDesempenhoPacienteInput = z.infer<
  typeof McpMetricasDesempenhoPacienteInputSchema
>;

export const McpAdesaoMetaSemanalInputSchema = z.object({
  patientId: z.string().uuid().optional(),
  weeks: z.number().int().min(1).max(12).default(4),
});
export type McpAdesaoMetaSemanalInput = z.infer<typeof McpAdesaoMetaSemanalInputSchema>;

// --- Grupo 3: Profissional Relatórios ---
export const McpResumoEvolucaoPacienteInputSchema = z
  .object({
    patientId: z.string().uuid(),
    fromDate: McpIsoDateSchema,
    toDate: McpIsoDateSchema,
  })
  .refine((data) => assertMaxDateRangeDays(data.fromDate, data.toDate), {
    message: 'Período inválido ou superior a 366 dias.',
  });
export type McpResumoEvolucaoPacienteInput = z.infer<
  typeof McpResumoEvolucaoPacienteInputSchema
>;

export const McpComparativoCarteiraInputSchema = z
  .object({
    fromDate: McpIsoDateSchema,
    toDate: McpIsoDateSchema,
    sortBy: z.enum(['adherence', 'accuracy', 'sessions']).default('adherence'),
  })
  .refine((data) => assertMaxDateRangeDays(data.fromDate, data.toDate), {
    message: 'Período inválido ou superior a 366 dias.',
  });
export type McpComparativoCarteiraInput = z.infer<
  typeof McpComparativoCarteiraInputSchema
>;

// --- Grupo 4: Profissional Escrita ---
export const McpCadastrarPacienteInputSchema = z.object({
  name: SanitizedNameSchema,
  birthDate: PatientBirthDateSchema,
  ageGroup: PatientAgeGroupSchema,
  responsibleEmail: NormalizedEmailSchema,
  gameIds: z
    .array(z.string().uuid())
    .max(50)
    .optional()
    .transform((ids) => (ids ? Array.from(new Set(ids)) : undefined)),
  weeklyGoal: WeeklyGoalInputSchema.optional(),
});
export type McpCadastrarPacienteInput = z.infer<typeof McpCadastrarPacienteInputSchema>;

export const McpAtualizarPacienteInputSchema = z.object({
  patientId: z.string().uuid(),
  name: SanitizedNameSchema.optional(),
  birthDate: PatientBirthDateSchema.optional(),
  ageGroup: PatientAgeGroupSchema.optional(),
});
export type McpAtualizarPacienteInput = z.infer<typeof McpAtualizarPacienteInputSchema>;

export const McpSalvarPlanoTerapeuticoInputSchema = z.object({
  patientId: z.string().uuid(),
  startDate: McpIsoDateSchema.optional(),
  status: TherapeuticPlanStatusSchema,
});
export type McpSalvarPlanoTerapeuticoInput = z.infer<
  typeof McpSalvarPlanoTerapeuticoInputSchema
>;

export const McpPrescreverJogoInputSchema = z.object({
  patientId: z.string().uuid(),
  gameId: z.string().uuid(),
  releasedLevelNumber: z.number().int().min(1).max(20).optional(),
});
export type McpPrescreverJogoInput = z.infer<typeof McpPrescreverJogoInputSchema>;

export const McpRemoverJogoDoPlanoInputSchema = z.object({
  patientId: z.string().uuid(),
  gameId: z.string().uuid(),
});
export type McpRemoverJogoDoPlanoInput = z.infer<typeof McpRemoverJogoDoPlanoInputSchema>;

export const McpConfigurarMetaSemanalInputSchema = z.object({
  patientId: z.string().uuid(),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).max(7),
  reminderTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Horário deve estar no formato HH:MM.')
    .nullable()
    .optional(),
  timezone: z.string().trim().min(3).max(64).default('America/Sao_Paulo'),
  isEnabled: z.boolean(),
});
export type McpConfigurarMetaSemanalInput = z.infer<
  typeof McpConfigurarMetaSemanalInputSchema
>;

// --- Grupo 5: Paciente e Autônomo ---
export const McpMeuHistoricoInputSchema = McpPaginationSchema.extend({
  fromDate: McpIsoDateSchema.optional(),
  toDate: McpIsoDateSchema.optional(),
  gameId: z.string().uuid().optional(),
}).refine((data) => assertMaxDateRangeDays(data.fromDate, data.toDate), {
  message: 'Período inválido ou superior a 366 dias.',
});
export type McpMeuHistoricoInput = z.infer<typeof McpMeuHistoricoInputSchema>;

export const McpMeuProgressoInputSchema = z
  .object({
    fromDate: McpIsoDateSchema.optional(),
    toDate: McpIsoDateSchema.optional(),
  })
  .refine((data) => assertMaxDateRangeDays(data.fromDate, data.toDate), {
    message: 'Período inválido ou superior a 366 dias.',
  });
export type McpMeuProgressoInput = z.infer<typeof McpMeuProgressoInputSchema>;

export const McpAjustarLembretesInputSchema = z.object({
  notificationsEnabled: z.boolean(),
  reminderTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Horário deve estar no formato HH:MM.')
    .nullable()
    .optional(),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).max(7).optional(),
});
export type McpAjustarLembretesInput = z.infer<typeof McpAjustarLembretesInputSchema>;

export const MCP_FORBIDDEN_OUTPUT_KEYS = [
  'email',
  'responsibleEmail',
  'cpf',
  'phone',
  'address',
  'password',
  'temporaryPassword',
  'token',
  'inviteUrl',
  'firebaseUid',
] as const;

export const McpSessionSummaryItemSchema = z.object({
  sessionId: z.string().uuid(),
  gameName: z.string(),
  levelNumber: z.number().int(),
  origin: GameSessionOriginSchema.optional(),
  status: GameSessionStatusSchema,
  startedAt: z.string().datetime(),
  durationSeconds: z.number().int().min(0),
  correctCount: z.number().int().min(0),
  errorCount: z.number().int().min(0),
  accuracyPercentage: z.number().min(0).max(100),
});
export type McpSessionSummaryItem = z.infer<typeof McpSessionSummaryItemSchema>;
