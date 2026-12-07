import { z } from 'zod';

export const GameMechanicTypeSchema = z.enum(['ASSOCIACAO', 'MEMORIA', 'SEQUENCIA']);
export type GameMechanicType = z.infer<typeof GameMechanicTypeSchema>;

export const GameRuntimeTypeSchema = z.enum(['INTERNAL', 'EXTERNAL_IFRAME']);
export type GameRuntimeType = z.infer<typeof GameRuntimeTypeSchema>;

export const GameThemeVariantSchema = z.enum(['ROSE', 'EMERALD', 'PURPLE', 'BLUE', 'AMBER']);
export type GameThemeVariant = z.infer<typeof GameThemeVariantSchema>;

export const GameSessionOriginSchema = z.enum([
  'CLINICA_PRESENCIAL',
  'CASA_REMOTO',
  'TESTE_PROFISSIONAL_AUTONOMO',
]);
export type GameSessionOrigin = z.infer<typeof GameSessionOriginSchema>;

export const GameSessionStatusSchema = z.enum(['IN_PROGRESS', 'COMPLETED', 'ABANDONED']);
export type GameSessionStatus = z.infer<typeof GameSessionStatusSchema>;

export const TherapeuticPlanStatusSchema = z.enum(['ACTIVE', 'PAUSED', 'COMPLETED']);
export type TherapeuticPlanStatus = z.infer<typeof TherapeuticPlanStatusSchema>;
