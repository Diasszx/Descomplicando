import { createZodDto } from 'nestjs-zod';
import {
  AuthSessionResponseSchema,
  CreatePatientRequestSchema,
  CreatePatientResponseSchema,
  FinishGameSessionRequestSchema,
  GameAttemptResponseSchema,
  GameCatalogResponseSchema,
  GameDetailResponseSchema,
  GameSessionDetailSchema,
  GameSessionHistoryResponseSchema,
  GameSessionSummarySchema,
  HealthResponseSchema,
  MfaSetupResponseSchema,
  PatientsListResponseSchema,
  RecordGameAttemptRequestSchema,
  StartGameSessionRequestSchema,
  StartGameSessionResponseSchema,
  SyncAuthRequestSchema,
  TotpCodeSchema,
  UpdatePatientRequestSchema,
  UpdatePatientResponseSchema,
} from '@fono/shared';

export class HealthResponseDto extends createZodDto(HealthResponseSchema) {}

export class SyncAuthRequestDto extends createZodDto(SyncAuthRequestSchema) {}
export class AuthSessionResponseDto extends createZodDto(AuthSessionResponseSchema) {}
export class MfaSetupResponseDto extends createZodDto(MfaSetupResponseSchema) {}
export class TotpCodeDto extends createZodDto(TotpCodeSchema) {}

export class GameCatalogResponseDto extends createZodDto(GameCatalogResponseSchema) {}
export class GameDetailResponseDto extends createZodDto(GameDetailResponseSchema) {}
export class StartGameSessionRequestDto extends createZodDto(StartGameSessionRequestSchema) {}
export class StartGameSessionResponseDto extends createZodDto(StartGameSessionResponseSchema) {}
export class RecordGameAttemptRequestDto extends createZodDto(RecordGameAttemptRequestSchema) {}
export class GameAttemptResponseDto extends createZodDto(GameAttemptResponseSchema) {}
export class FinishGameSessionRequestDto extends createZodDto(FinishGameSessionRequestSchema) {}
export class GameSessionSummaryDto extends createZodDto(GameSessionSummarySchema) {}
export class GameSessionHistoryResponseDto extends createZodDto(
  GameSessionHistoryResponseSchema,
) {}
export class GameSessionDetailDto extends createZodDto(GameSessionDetailSchema) {}

export class CreatePatientRequestDto extends createZodDto(CreatePatientRequestSchema) {}
export class CreatePatientResponseDto extends createZodDto(CreatePatientResponseSchema) {}
export class UpdatePatientRequestDto extends createZodDto(UpdatePatientRequestSchema) {}
export class UpdatePatientResponseDto extends createZodDto(UpdatePatientResponseSchema) {}
export class PatientsListResponseDto extends createZodDto(PatientsListResponseSchema) {}
