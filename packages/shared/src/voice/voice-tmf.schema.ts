import { z } from 'zod';
import { GameSessionOriginSchema, GameSessionStatusSchema } from '../games/games.enums';

export const VOICE_TMF_PRESET_PHONEMES = ['A', 'E', 'I', 'O', 'U', 'S', 'Z'] as const;
export type VoiceTmfPresetPhoneme = (typeof VOICE_TMF_PRESET_PHONEMES)[number];

export const VOICE_TMF_ALLOWED_AUDIO_MIME_TYPES = [
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/mpeg',
  'audio/wav',
  'audio/aac',
  'audio/x-m4a',
] as const;

export const VOICE_TMF_MAX_AUDIO_BYTES = 5 * 1024 * 1024;
export const VOICE_TMF_MAX_AUDIO_BASE64_LENGTH = 7_000_000;

export const VoiceTmfEvaluationStatusSchema = z.enum([
  'BELOW_MIN',
  'WITHIN_RANGE',
  'ABOVE_MAX',
]);
export type VoiceTmfEvaluationStatus = z.infer<typeof VoiceTmfEvaluationStatusSchema>;

export function normalizeAudioMimeType(raw: string): string {
  return (raw.split(';')[0] ?? '').trim().toLowerCase();
}

export function evaluateTmfDuration(
  durationMs: number,
  minDurationSeconds: number,
  maxDurationSeconds: number,
): VoiceTmfEvaluationStatus {
  if (durationMs < minDurationSeconds * 1000) {
    return 'BELOW_MIN';
  }
  if (durationMs > maxDurationSeconds * 1000) {
    return 'ABOVE_MAX';
  }
  return 'WITHIN_RANGE';
}

export const VoiceTmfTargetPhonemeSchema = z
  .string()
  .trim()
  .min(1, 'Informe a letra ou fonema alvo.')
  .max(10, 'Use no máximo 10 caracteres para a letra ou fonema.')
  .transform((value) => value.toUpperCase());

export const VoiceTmfProtocolFieldsSchema = z.object({
  targetPhoneme: VoiceTmfTargetPhonemeSchema,
  repetitions: z
    .number()
    .int('Informe um número inteiro de repetições.')
    .min(1, 'Mínimo de 1 repetição.')
    .max(10, 'Máximo de 10 repetições.'),
  minDurationSeconds: z
    .number()
    .int('Informe o tempo mínimo em segundos inteiros.')
    .min(1, 'O tempo mínimo deve ser de pelo menos 1 segundo.')
    .max(120, 'O tempo mínimo deve ser de no máximo 120 segundos.'),
  maxDurationSeconds: z
    .number()
    .int('Informe o tempo máximo em segundos inteiros.')
    .min(1, 'O tempo máximo deve ser de pelo menos 1 segundo.')
    .max(120, 'O tempo máximo deve ser de no máximo 120 segundos.'),
  intervalSeconds: z
    .number()
    .int('Informe o intervalo em segundos inteiros.')
    .min(0, 'O intervalo não pode ser negativo.')
    .max(120, 'O intervalo máximo é de 120 segundos.'),
});
export type VoiceTmfProtocolFields = z.infer<typeof VoiceTmfProtocolFieldsSchema>;

export const VoiceTmfProtocolSchema = VoiceTmfProtocolFieldsSchema.refine(
  (data) => data.maxDurationSeconds >= data.minDurationSeconds,
  {
    path: ['maxDurationSeconds'],
    message: 'O tempo máximo deve ser maior ou igual ao tempo mínimo.',
  },
);

export const CreateVoiceTmfPrescriptionRequestSchema = VoiceTmfProtocolFieldsSchema.extend({
  patientId: z.string().uuid('Identificador de paciente inválido.'),
}).refine((data) => data.maxDurationSeconds >= data.minDurationSeconds, {
  path: ['maxDurationSeconds'],
  message: 'O tempo máximo deve ser maior ou igual ao tempo mínimo.',
});
export type CreateVoiceTmfPrescriptionRequest = z.infer<
  typeof CreateVoiceTmfPrescriptionRequestSchema
>;

export const VoiceTmfPrescriptionSchema = z.object({
  id: z.string().uuid(),
  patientId: z.string().uuid(),
  professionalId: z.string().uuid(),
  targetPhoneme: z.string(),
  repetitions: z.number().int().min(1),
  minDurationSeconds: z.number().int().min(1),
  maxDurationSeconds: z.number().int().min(1),
  intervalSeconds: z.number().int().min(0),
  isActive: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type VoiceTmfPrescription = z.infer<typeof VoiceTmfPrescriptionSchema>;

export const ActiveVoiceTmfPrescriptionResponseSchema = z.object({
  prescription: VoiceTmfPrescriptionSchema.nullable(),
});
export type ActiveVoiceTmfPrescriptionResponse = z.infer<
  typeof ActiveVoiceTmfPrescriptionResponseSchema
>;

export const StartVoiceTmfSessionRequestSchema = z
  .object({
    patientId: z.string().uuid('Identificador de paciente inválido.').optional(),
    prescriptionId: z.string().uuid('Identificador de prescrição inválido.').optional(),
    targetPhoneme: VoiceTmfTargetPhonemeSchema.optional(),
    repetitions: z.number().int().min(1).max(10).optional(),
    minDurationSeconds: z.number().int().min(1).max(120).optional(),
    maxDurationSeconds: z.number().int().min(1).max(120).optional(),
    intervalSeconds: z.number().int().min(0).max(120).optional(),
  })
  .refine(
    (data) =>
      data.minDurationSeconds === undefined ||
      data.maxDurationSeconds === undefined ||
      data.maxDurationSeconds >= data.minDurationSeconds,
    {
      path: ['maxDurationSeconds'],
      message: 'O tempo máximo deve ser maior ou igual ao tempo mínimo.',
    },
  );
export type StartVoiceTmfSessionRequest = z.infer<typeof StartVoiceTmfSessionRequestSchema>;

export const StartVoiceTmfSessionResponseSchema = z.object({
  sessionId: z.string().uuid(),
  prescriptionId: z.string().uuid().nullable(),
  patientId: z.string().uuid().nullable(),
  origin: GameSessionOriginSchema,
  status: z.literal('IN_PROGRESS'),
  targetPhoneme: z.string(),
  repetitions: z.number().int().min(1),
  minDurationSeconds: z.number().int().min(1),
  maxDurationSeconds: z.number().int().min(1),
  intervalSeconds: z.number().int().min(0),
  startedAt: z.string().datetime(),
});
export type StartVoiceTmfSessionResponse = z.infer<typeof StartVoiceTmfSessionResponseSchema>;

export const RecordVoiceTmfAttemptRequestSchema = z
  .object({
    attemptNumber: z.number().int().min(1).max(10),
    durationMs: z
      .number()
      .int('Duração deve ser um número inteiro em milissegundos.')
      .min(100, 'A gravação é muito curta.')
      .max(180_000, 'A gravação excede o limite de segurança de 3 minutos.'),
    audioBase64: z
      .string()
      .min(1)
      .max(VOICE_TMF_MAX_AUDIO_BASE64_LENGTH, 'Arquivo de áudio excede o tamanho máximo permitido (5 MB).')
      .optional(),
    audioMimeType: z
      .string()
      .trim()
      .min(3)
      .max(100)
      .refine(
        (value) =>
          (VOICE_TMF_ALLOWED_AUDIO_MIME_TYPES as ReadonlyArray<string>).includes(
            normalizeAudioMimeType(value),
          ),
        'Formato de áudio não suportado.',
      )
      .optional(),
  })
  .refine(
    (data) => Boolean(data.audioBase64) === Boolean(data.audioMimeType),
    {
      path: ['audioMimeType'],
      message: 'Informe audioBase64 e audioMimeType juntos.',
    },
  );
export type RecordVoiceTmfAttemptRequest = z.infer<typeof RecordVoiceTmfAttemptRequestSchema>;

export const VoiceTmfAttemptSummarySchema = z.object({
  id: z.string().uuid(),
  sessionId: z.string().uuid(),
  attemptNumber: z.number().int().min(1),
  durationMs: z.number().int().min(0),
  evaluationStatus: VoiceTmfEvaluationStatusSchema,
  hasAudio: z.boolean(),
  audioMimeType: z.string().nullable(),
  audioSizeBytes: z.number().int().min(0),
  createdAt: z.string().datetime(),
});
export type VoiceTmfAttemptSummary = z.infer<typeof VoiceTmfAttemptSummarySchema>;

export const FinishVoiceTmfSessionRequestSchema = z.object({
  status: z.enum(['COMPLETED', 'ABANDONED']),
});
export type FinishVoiceTmfSessionRequest = z.infer<typeof FinishVoiceTmfSessionRequestSchema>;

export const VoiceTmfSessionSummarySchema = z.object({
  id: z.string().uuid(),
  prescriptionId: z.string().uuid().nullable(),
  patientId: z.string().uuid().nullable(),
  patientName: z.string().nullable(),
  origin: GameSessionOriginSchema,
  status: GameSessionStatusSchema,
  targetPhoneme: z.string(),
  repetitions: z.number().int().min(1),
  minDurationSeconds: z.number().int().min(1),
  maxDurationSeconds: z.number().int().min(1),
  intervalSeconds: z.number().int().min(0),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().nullable(),
  averageDurationMs: z.number().int().min(0),
  minRecordedMs: z.number().int().min(0),
  maxRecordedMs: z.number().int().min(0),
  belowMinCount: z.number().int().min(0),
  withinRangeCount: z.number().int().min(0),
  aboveMaxCount: z.number().int().min(0),
  attemptsCount: z.number().int().min(0),
});
export type VoiceTmfSessionSummary = z.infer<typeof VoiceTmfSessionSummarySchema>;

export const VoiceTmfSessionDetailSchema = VoiceTmfSessionSummarySchema.extend({
  attempts: z.array(VoiceTmfAttemptSummarySchema),
});
export type VoiceTmfSessionDetail = z.infer<typeof VoiceTmfSessionDetailSchema>;

export const VoiceTmfSessionHistoryResponseSchema = z.object({
  items: z.array(VoiceTmfSessionSummarySchema),
});
export type VoiceTmfSessionHistoryResponse = z.infer<typeof VoiceTmfSessionHistoryResponseSchema>;
