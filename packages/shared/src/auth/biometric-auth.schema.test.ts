import { describe, expect, it } from 'vitest';
import {
  CreateBiometricChallengeRequestSchema,
  RegisterBiometricCredentialRequestSchema,
  VerifyBiometricChallengeRequestSchema,
} from './biometric-auth.schema';

const VALID_BASE64_64 = 'A'.repeat(88);
const VALID_UUID = '550e8400-e29b-41d4-a716-446655440000';

describe('biometric-auth.schema', () => {
  it('valida registro de credencial biométrica e sanitiza tags HTML no deviceLabel', () => {
    const parsed = RegisterBiometricCredentialRequestSchema.parse({
      publicKeySpki: VALID_BASE64_64,
      deviceLabel: '  <b>Pixel 8</b>  Pro  ',
      platform: 'ANDROID',
    });

    expect(parsed.deviceLabel).toBe('Pixel 8 Pro');
    expect(parsed.platform).toBe('ANDROID');
  });

  it('rejeita chave pública curta ou fora de Base64', () => {
    expect(() =>
      RegisterBiometricCredentialRequestSchema.parse({
        publicKeySpki: 'short',
        deviceLabel: 'iPhone',
        platform: 'IOS',
      }),
    ).toThrow();

    expect(() =>
      RegisterBiometricCredentialRequestSchema.parse({
        publicKeySpki: `${'A'.repeat(70)}!@#`,
        deviceLabel: 'iPhone',
        platform: 'IOS',
      }),
    ).toThrow();
  });

  it('valida criação e verificação de desafio biométrico', () => {
    expect(
      CreateBiometricChallengeRequestSchema.parse({ credentialId: VALID_UUID }).credentialId,
    ).toBe(VALID_UUID);

    const verified = VerifyBiometricChallengeRequestSchema.parse({
      credentialId: VALID_UUID,
      challengeId: VALID_UUID,
      signature: VALID_BASE64_64,
    });
    expect(verified.signature).toBe(VALID_BASE64_64);
  });
});
