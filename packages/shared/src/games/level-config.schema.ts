import { z } from 'zod';
import { RelativeMediaPathSchema } from './media-path.schema';

export const SoundImageOptionSchema = z.object({
  optionId: z.string().trim().min(1).max(64),
  label: z.string().trim().min(1).max(120),
  imagePath: RelativeMediaPathSchema,
  imageAlt: z.string().trim().min(1).max(160),
});
export type SoundImageOption = z.infer<typeof SoundImageOptionSchema>;

export const SoundImageRoundSchema = z
  .object({
    stimulusId: z.string().trim().min(1).max(64),
    stimulusLabel: z.string().trim().min(1).max(120),
    audioPath: RelativeMediaPathSchema,
    correctOptionId: z.string().trim().min(1).max(64),
    options: z.array(SoundImageOptionSchema).min(2).max(4),
  })
  .superRefine((round, ctx) => {
    const optionIds = new Set<string>();
    for (let index = 0; index < round.options.length; index += 1) {
      const option = round.options[index];
      if (!option) continue;
      if (optionIds.has(option.optionId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['options', index, 'optionId'],
          message: `optionId duplicado na rodada: ${option.optionId}`,
        });
      }
      optionIds.add(option.optionId);
    }

    if (!optionIds.has(round.correctOptionId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['correctOptionId'],
        message: 'correctOptionId deve corresponder a uma das opções da rodada',
      });
    }
  });
export type SoundImageRound = z.infer<typeof SoundImageRoundSchema>;

export const SoundImageLevelConfigSchema = z.object({
  mechanicType: z.literal('ASSOCIACAO'),
  rounds: z.array(SoundImageRoundSchema).min(1).max(20),
});
export type SoundImageLevelConfig = z.infer<typeof SoundImageLevelConfigSchema>;

export const GameLevelConfigSchema = z.discriminatedUnion('mechanicType', [
  SoundImageLevelConfigSchema,
]);
export type GameLevelConfig = z.infer<typeof GameLevelConfigSchema>;
