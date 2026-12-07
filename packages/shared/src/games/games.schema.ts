import { z } from 'zod';
import {
  GameThemeVariantSchema,
  GameMechanicTypeSchema,
  GameRuntimeTypeSchema,
  GameSessionOriginSchema,
  GameSessionStatusSchema,
  TherapeuticPlanStatusSchema,
} from './games.enums';
import { GameLevelConfigSchema } from './level-config.schema';
import { RelativeMediaPathSchema } from './media-path.schema';

export const GameCatalogItemSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(150),
  description: z.string().nullable(),
  categoryLabel: z.string().trim().min(1).max(100),
  theme: GameThemeVariantSchema,
  coverImagePath: RelativeMediaPathSchema.nullable(),
  mechanicType: GameMechanicTypeSchema,
  runtimeType: GameRuntimeTypeSchema,
  levelsCount: z.number().int().min(0),
});
export type GameCatalogItem = z.infer<typeof GameCatalogItemSchema>;

export const GameCatalogResponseSchema = z.object({
  items: z.array(GameCatalogItemSchema),
});
export type GameCatalogResponse = z.infer<typeof GameCatalogResponseSchema>;

export const GameLevelDetailSchema = z.object({
  id: z.string().uuid(),
  levelNumber: z.number().int().min(1),
  title: z.string().trim().min(1).max(120),
  difficultyLabel: z.string().trim().min(1).max(60),
  config: GameLevelConfigSchema,
  isUnlocked: z.boolean(),
  isCompleted: z.boolean(),
});
export type GameLevelDetail = z.infer<typeof GameLevelDetailSchema>;

export const GameDetailResponseSchema = GameCatalogItemSchema.extend({
  externalUrl: z.string().url().nullable(),
  levels: z.array(GameLevelDetailSchema),
});
export type GameDetailResponse = z.infer<typeof GameDetailResponseSchema>;

export const StartGameSessionRequestSchema = z.object({
  gameId: z.string().uuid(),
  levelId: z.string().uuid(),
  patientId: z.string().uuid().optional(),
});
export type StartGameSessionRequest = z.infer<typeof StartGameSessionRequestSchema>;

export const StartGameSessionResponseSchema = z.object({
  sessionId: z.string().uuid(),
  gameId: z.string().uuid(),
  levelId: z.string().uuid(),
  patientId: z.string().uuid().nullable(),
  origin: GameSessionOriginSchema,
  status: z.literal('IN_PROGRESS'),
  startedAt: z.string().datetime(),
});
export type StartGameSessionResponse = z.infer<typeof StartGameSessionResponseSchema>;

export const RecordGameAttemptRequestSchema = z.object({
  sequenceOrder: z.number().int().min(1),
  roundNumber: z.number().int().min(1),
  stimulusId: z.string().trim().min(1).max(64),
  stimulusLabel: z.string().trim().min(1).max(120),
  selectedOptionId: z.string().trim().min(1).max(64),
  selectedOptionLabel: z.string().trim().min(1).max(120),
  isCorrect: z.boolean(),
  reactionTimeMs: z.number().int().min(0).max(300_000),
});
export type RecordGameAttemptRequest = z.infer<typeof RecordGameAttemptRequestSchema>;

export const GameAttemptResponseSchema = RecordGameAttemptRequestSchema.extend({
  id: z.string().uuid(),
  sessionId: z.string().uuid(),
  createdAt: z.string().datetime(),
});
export type GameAttemptResponse = z.infer<typeof GameAttemptResponseSchema>;

export const FinishGameSessionRequestSchema = z.object({
  status: z.enum(['COMPLETED', 'ABANDONED']),
});
export type FinishGameSessionRequest = z.infer<typeof FinishGameSessionRequestSchema>;

export const GameSessionSummarySchema = z.object({
  id: z.string().uuid(),
  gameId: z.string().uuid(),
  gameName: z.string(),
  gameSlug: z.string(),
  levelId: z.string().uuid(),
  levelNumber: z.number().int().min(1),
  levelTitle: z.string(),
  patientId: z.string().uuid().nullable(),
  patientName: z.string().nullable(),
  origin: GameSessionOriginSchema,
  status: GameSessionStatusSchema,
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().nullable(),
  correctCount: z.number().int().min(0),
  errorCount: z.number().int().min(0),
  totalAttempts: z.number().int().min(0),
  durationSeconds: z.number().int().min(0),
  accuracyPercentage: z.number().min(0).max(100),
});
export type GameSessionSummary = z.infer<typeof GameSessionSummarySchema>;

export const GameSessionHistoryResponseSchema = z.object({
  items: z.array(GameSessionSummarySchema),
});
export type GameSessionHistoryResponse = z.infer<typeof GameSessionHistoryResponseSchema>;

export const GameSessionDetailSchema = GameSessionSummarySchema.extend({
  attempts: z.array(GameAttemptResponseSchema),
});
export type GameSessionDetail = z.infer<typeof GameSessionDetailSchema>;

export const ClinicalPatientListItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(150),
  ageGroup: z.string().trim().min(1).max(50),
  activePlanStatus: TherapeuticPlanStatusSchema.nullable(),
});
export type ClinicalPatientListItem = z.infer<typeof ClinicalPatientListItemSchema>;

export const ClinicalPatientsContextResponseSchema = z.object({
  items: z.array(ClinicalPatientListItemSchema),
});
export type ClinicalPatientsContextResponse = z.infer<typeof ClinicalPatientsContextResponseSchema>;
