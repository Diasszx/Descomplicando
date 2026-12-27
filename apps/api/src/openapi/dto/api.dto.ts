import { createZodDto } from 'nestjs-zod';
import {
  AiConnectionAuditListResponseSchema,
  AiConnectionsListResponseSchema,
  ActiveVoiceTmfPrescriptionResponseSchema,
  AuthSessionResponseSchema,
  CreateVoiceTmfPrescriptionRequestSchema,
  FinishVoiceTmfSessionRequestSchema,
  RecordVoiceTmfAttemptRequestSchema,
  StartVoiceTmfSessionRequestSchema,
  StartVoiceTmfSessionResponseSchema,
  VoiceTmfAttemptSummarySchema,
  VoiceTmfPrescriptionSchema,
  VoiceTmfSessionDetailSchema,
  VoiceTmfSessionHistoryResponseSchema,
  BiometricCredentialResponseSchema,
  ConfirmPatientInviteRequestSchema,
  CreateBiometricChallengeRequestSchema,
  CreateBiometricChallengeResponseSchema,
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
  PatientInviteActionResponseSchema,
  PatientsListResponseSchema,
  RecordGameAttemptRequestSchema,
  RegisterBiometricCredentialRequestSchema,
  RegisterNotificationDeviceRequestSchema,
  RegisterNotificationDeviceResponseSchema,
  RevokeBiometricCredentialResponseSchema,
  StartGameSessionRequestSchema,
  StartGameSessionResponseSchema,
  SyncAuthRequestSchema,
  TotpCodeSchema,
  UnregisterNotificationDeviceRequestSchema,
  UpdateNotificationPreferencesRequestSchema,
  UpdatePatientRequestSchema,
  UpdatePatientResponseSchema,
  VerifyBiometricChallengeRequestSchema,
  VerifyBiometricChallengeResponseSchema,
  WeeklyGoalProgressSchema,
} from '@fono/shared';

export class HealthResponseDto extends createZodDto(HealthResponseSchema) {}

export class SyncAuthRequestDto extends createZodDto(SyncAuthRequestSchema) {}
export class AuthSessionResponseDto extends createZodDto(AuthSessionResponseSchema) {}
export class MfaSetupResponseDto extends createZodDto(MfaSetupResponseSchema) {}
export class TotpCodeDto extends createZodDto(TotpCodeSchema) {}
export class RegisterBiometricCredentialRequestDto extends createZodDto(
  RegisterBiometricCredentialRequestSchema,
) {}
export class BiometricCredentialResponseDto extends createZodDto(
  BiometricCredentialResponseSchema,
) {}
export class CreateBiometricChallengeRequestDto extends createZodDto(
  CreateBiometricChallengeRequestSchema,
) {}
export class CreateBiometricChallengeResponseDto extends createZodDto(
  CreateBiometricChallengeResponseSchema,
) {}
export class VerifyBiometricChallengeRequestDto extends createZodDto(
  VerifyBiometricChallengeRequestSchema,
) {}
export class VerifyBiometricChallengeResponseDto extends createZodDto(
  VerifyBiometricChallengeResponseSchema,
) {}
export class RevokeBiometricCredentialResponseDto extends createZodDto(
  RevokeBiometricCredentialResponseSchema,
) {}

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

export class WeeklyGoalProgressDto extends createZodDto(WeeklyGoalProgressSchema) {}
export class RegisterNotificationDeviceRequestDto extends createZodDto(
  RegisterNotificationDeviceRequestSchema,
) {}
export class RegisterNotificationDeviceResponseDto extends createZodDto(
  RegisterNotificationDeviceResponseSchema,
) {}
export class UnregisterNotificationDeviceRequestDto extends createZodDto(
  UnregisterNotificationDeviceRequestSchema,
) {}
export class UpdateNotificationPreferencesRequestDto extends createZodDto(
  UpdateNotificationPreferencesRequestSchema,
) {}

export class ConfirmPatientInviteRequestDto extends createZodDto(
  ConfirmPatientInviteRequestSchema,
) {}
export class PatientInviteActionResponseDto extends createZodDto(
  PatientInviteActionResponseSchema,
) {}
export class AiConnectionsListResponseDto extends createZodDto(
  AiConnectionsListResponseSchema,
) {}
export class AiConnectionAuditListResponseDto extends createZodDto(
  AiConnectionAuditListResponseSchema,
) {}

export class CreateVoiceTmfPrescriptionRequestDto extends createZodDto(
  CreateVoiceTmfPrescriptionRequestSchema,
) {}
export class VoiceTmfPrescriptionDto extends createZodDto(VoiceTmfPrescriptionSchema) {}
export class ActiveVoiceTmfPrescriptionResponseDto extends createZodDto(
  ActiveVoiceTmfPrescriptionResponseSchema,
) {}
export class StartVoiceTmfSessionRequestDto extends createZodDto(
  StartVoiceTmfSessionRequestSchema,
) {}
export class StartVoiceTmfSessionResponseDto extends createZodDto(
  StartVoiceTmfSessionResponseSchema,
) {}
export class RecordVoiceTmfAttemptRequestDto extends createZodDto(
  RecordVoiceTmfAttemptRequestSchema,
) {}
export class VoiceTmfAttemptSummaryDto extends createZodDto(VoiceTmfAttemptSummarySchema) {}
export class FinishVoiceTmfSessionRequestDto extends createZodDto(
  FinishVoiceTmfSessionRequestSchema,
) {}
export class VoiceTmfSessionDetailDto extends createZodDto(VoiceTmfSessionDetailSchema) {}
export class VoiceTmfSessionHistoryResponseDto extends createZodDto(
  VoiceTmfSessionHistoryResponseSchema,
) {}
