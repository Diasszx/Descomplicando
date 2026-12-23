import { z } from 'zod';

export const DEFAULT_WEEKLY_GOAL_TIMEZONE = 'America/Recife';
export const DEFAULT_WEEKLY_GOAL_TIMEZONE_LABEL = 'Recife';

export const ISO_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

export const NotificationPlatformSchema = z.enum(['ANDROID', 'IOS', 'WEB']);
export type NotificationPlatform = z.infer<typeof NotificationPlatformSchema>;

const REMINDER_TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const ReminderTimeSchema = z
  .string()
  .trim()
  .regex(REMINDER_TIME_REGEX, 'Informe um horário válido no formato HH:mm (ex.: 18:00).');

export const WeeklyGoalInputSchema = z
  .object({
    daysOfWeek: z
      .array(
        z
          .number({ invalid_type_error: 'Dia da semana inválido.' })
          .int('Dia da semana deve ser um número inteiro.')
          .min(1, 'Dia da semana deve estar entre 1 (segunda) e 7 (domingo).')
          .max(7, 'Dia da semana deve estar entre 1 (segunda) e 7 (domingo).'),
      )
      .max(7, 'Selecione no máximo 7 dias da semana.')
      .transform((days) => Array.from(new Set(days)).sort((a, b) => a - b)),
    reminderTime: z
      .string()
      .trim()
      .nullable()
      .transform((value) => (value && value.length > 0 ? value : null)),
  })
  .superRefine((data, ctx) => {
    if (data.daysOfWeek.length > 0) {
      if (!data.reminderTime) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['reminderTime'],
          message: 'Informe o horário do lembrete quando houver dias selecionados.',
        });
        return;
      }

      if (!REMINDER_TIME_REGEX.test(data.reminderTime)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['reminderTime'],
          message: 'Informe um horário válido no formato HH:mm (ex.: 18:00).',
        });
      }
    }
  })
  .transform((data) => ({
    daysOfWeek: data.daysOfWeek,
    reminderTime: data.daysOfWeek.length > 0 ? (data.reminderTime ?? null) : null,
  }));

export type WeeklyGoalInput = z.infer<typeof WeeklyGoalInputSchema>;
export type WeeklyGoalFormInput = z.input<typeof WeeklyGoalInputSchema>;

export const WeeklyGoalProgressSchema = z.object({
  isEnabled: z.boolean(),
  daysOfWeek: z.array(z.number().int().min(1).max(7)).max(7),
  reminderTime: ReminderTimeSchema.nullable(),
  timezone: z.string().trim().min(1).max(64),
  targetDaysPerWeek: z.number().int().min(0).max(7),
  completedDaysThisWeek: z.number().int().min(0).max(7),
  remainingDaysThisWeek: z.number().int().min(0).max(7),
  isGoalMetThisWeek: z.boolean(),
  completedToday: z.boolean(),
  completedDatesThisWeek: z.array(z.string().regex(ISO_DATE_REGEX)),
  weekStartDate: z.string().regex(ISO_DATE_REGEX),
  weekEndDate: z.string().regex(ISO_DATE_REGEX),
  patientNotificationsEnabled: z.boolean(),
});
export type WeeklyGoalProgress = z.infer<typeof WeeklyGoalProgressSchema>;

const sanitizeDeviceLabel = (value: string | null | undefined): string | null => {
  if (!value) {
    return null;
  }
  const cleaned = value.replace(/<[^>]*>/g, '').trim();
  return cleaned.length > 0 ? cleaned.slice(0, 120) : null;
};

export const RegisterNotificationDeviceRequestSchema = z.object({
  token: z
    .string({ required_error: 'Token do dispositivo é obrigatório.' })
    .trim()
    .min(20, 'Token do dispositivo inválido.')
    .max(512, 'Token do dispositivo excede o tamanho permitido.'),
  platform: NotificationPlatformSchema.default('ANDROID'),
  deviceLabel: z
    .string()
    .max(120, 'Rótulo do dispositivo deve ter no máximo 120 caracteres.')
    .nullable()
    .optional()
    .transform((value) => sanitizeDeviceLabel(value)),
});
export type RegisterNotificationDeviceRequest = z.infer<
  typeof RegisterNotificationDeviceRequestSchema
>;

export const RegisterNotificationDeviceResponseSchema = z.object({
  registered: z.boolean(),
  platform: NotificationPlatformSchema,
});
export type RegisterNotificationDeviceResponse = z.infer<
  typeof RegisterNotificationDeviceResponseSchema
>;

export const UnregisterNotificationDeviceRequestSchema = z.object({
  token: z
    .string({ required_error: 'Token do dispositivo é obrigatório.' })
    .trim()
    .min(20, 'Token do dispositivo inválido.')
    .max(512, 'Token do dispositivo excede o tamanho permitido.'),
});
export type UnregisterNotificationDeviceRequest = z.infer<
  typeof UnregisterNotificationDeviceRequestSchema
>;

export const UpdateNotificationPreferencesRequestSchema = z.object({
  patientNotificationsEnabled: z.boolean({
    required_error: 'Informe se as notificações estão ativadas.',
  }),
});
export type UpdateNotificationPreferencesRequest = z.infer<
  typeof UpdateNotificationPreferencesRequestSchema
>;
