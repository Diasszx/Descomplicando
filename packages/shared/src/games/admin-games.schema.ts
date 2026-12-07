import { z } from 'zod';
import {
  GameThemeVariantSchema,
  GameMechanicTypeSchema,
  GameRuntimeTypeSchema,
} from './games.enums';
import { GameLevelConfigSchema } from './level-config.schema';
import { RelativeMediaPathSchema } from './media-path.schema';

export const UpsertAdminGameRequestSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug deve conter apenas letras minúsculas, números e hífens'),
    name: z.string().trim().min(2).max(150),
    description: z.string().trim().max(1000).nullable().optional(),
    categoryLabel: z.string().trim().min(2).max(100),
    theme: GameThemeVariantSchema.default('EMERALD'),
    coverImagePath: RelativeMediaPathSchema.nullable().optional(),
    mechanicType: GameMechanicTypeSchema,
    runtimeType: GameRuntimeTypeSchema.default('INTERNAL'),
    externalUrl: z.string().trim().url().nullable().optional(),
    isActive: z.boolean().default(true),
    exerciseIds: z.array(z.string().uuid()).default([]),
  })
  .superRefine((data, ctx) => {
    if (data.runtimeType === 'EXTERNAL_IFRAME' && !data.externalUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['externalUrl'],
        message: 'externalUrl é obrigatória quando runtimeType for EXTERNAL_IFRAME',
      });
    }
  });
export type UpsertAdminGameRequest = z.infer<typeof UpsertAdminGameRequestSchema>;

export const UpsertAdminGameLevelRequestSchema = z.object({
  title: z.string().trim().min(2).max(120),
  difficultyLabel: z.string().trim().min(2).max(60),
  isActive: z.boolean().default(true),
  config: GameLevelConfigSchema,
});
export type UpsertAdminGameLevelRequest = z.infer<typeof UpsertAdminGameLevelRequestSchema>;

export const AssignPatientPlanGamesRequestSchema = z.object({
  gameIds: z.array(z.string().uuid()).min(1, 'Informe ao menos um jogo para liberação'),
});
export type AssignPatientPlanGamesRequest = z.infer<typeof AssignPatientPlanGamesRequestSchema>;
