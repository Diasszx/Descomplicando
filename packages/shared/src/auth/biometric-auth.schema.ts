import { z } from 'zod';
import { AuthSessionResponseSchema } from './auth.schema';

const BASE64_REGEX = /^[A-Za-z0-9+/=_-]+$/;

function sanitizeDeviceLabel(raw: string): string {
  return raw
    .trim()
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ');
}

export const BiometricPlatformSchema = z.enum(['ANDROID', 'IOS']);
export type BiometricPlatform = z.infer<typeof BiometricPlatformSchema>;

export const BiometricCredentialStatusSchema = z.enum(['ACTIVE', 'REVOKED']);
export type BiometricCredentialStatus = z.infer<typeof BiometricCredentialStatusSchema>;

export const RegisterBiometricCredentialRequestSchema = z.object({
  publicKeySpki: z
    .string()
    .trim()
    .min(44, 'Chave pública biométrica inválida.')
    .max(512, 'Chave pública biométrica excede o tamanho permitido.')
    .regex(BASE64_REGEX, 'Chave pública biométrica deve estar em formato Base64 válido.'),
  deviceLabel: z
    .string()
    .transform(sanitizeDeviceLabel)
    .pipe(
      z
        .string()
        .min(1, 'Nome do dispositivo é obrigatório.')
        .max(120, 'Nome do dispositivo deve ter no máximo 120 caracteres.'),
    ),
  platform: BiometricPlatformSchema,
});
export type RegisterBiometricCredentialRequest = z.infer<
  typeof RegisterBiometricCredentialRequestSchema
>;

export const BiometricCredentialResponseSchema = z.object({
  credentialId: z.string().uuid(),
  deviceLabel: z.string(),
  platform: BiometricPlatformSchema,
  status: BiometricCredentialStatusSchema,
  createdAt: z.string().datetime(),
  lastUsedAt: z.string().datetime().nullable(),
});
export type BiometricCredentialResponse = z.infer<typeof BiometricCredentialResponseSchema>;

export const CreateBiometricChallengeRequestSchema = z.object({
  credentialId: z.string().uuid('Identificador de credencial biométrica inválido.'),
});
export type CreateBiometricChallengeRequest = z.infer<typeof CreateBiometricChallengeRequestSchema>;

export const CreateBiometricChallengeResponseSchema = z.object({
  challengeId: z.string().uuid(),
  challenge: z.string().min(20).max(128),
  expiresAt: z.string().datetime(),
});
export type CreateBiometricChallengeResponse = z.infer<
  typeof CreateBiometricChallengeResponseSchema
>;

export const VerifyBiometricChallengeRequestSchema = z.object({
  credentialId: z.string().uuid('Identificador de credencial biométrica inválido.'),
  challengeId: z.string().uuid('Identificador de desafio biométrico inválido.'),
  signature: z
    .string()
    .trim()
    .min(64, 'Assinatura biométrica inválida.')
    .max(512, 'Assinatura biométrica excede o tamanho permitido.')
    .regex(BASE64_REGEX, 'Assinatura biométrica deve estar em formato Base64 válido.'),
});
export type VerifyBiometricChallengeRequest = z.infer<typeof VerifyBiometricChallengeRequestSchema>;

export const VerifyBiometricChallengeResponseSchema = z.object({
  customToken: z.string().min(20),
  session: AuthSessionResponseSchema,
});
export type VerifyBiometricChallengeResponse = z.infer<
  typeof VerifyBiometricChallengeResponseSchema
>;

export const RevokeBiometricCredentialResponseSchema = z.object({
  revoked: z.boolean(),
});
export type RevokeBiometricCredentialResponse = z.infer<
  typeof RevokeBiometricCredentialResponseSchema
>;
