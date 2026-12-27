import { describe, expect, it } from 'vitest';
import {
  CreateVoiceTmfPrescriptionRequestSchema,
  RecordVoiceTmfAttemptRequestSchema,
  evaluateTmfDuration,
  normalizeAudioMimeType,
} from './voice-tmf.schema';

describe('voice-tmf.schema', () => {
  it('classifica corretamente abaixo do mínimo, dentro da faixa e acima do máximo', () => {
    expect(evaluateTmfDuration(7999, 8, 20)).toBe('BELOW_MIN');
    expect(evaluateTmfDuration(8000, 8, 20)).toBe('WITHIN_RANGE');
    expect(evaluateTmfDuration(15200, 8, 20)).toBe('WITHIN_RANGE');
    expect(evaluateTmfDuration(20000, 8, 20)).toBe('WITHIN_RANGE');
    expect(evaluateTmfDuration(20001, 8, 20)).toBe('ABOVE_MAX');
  });

  it('normaliza fonema alvo para maiúsculo e rejeita max < min', () => {
    const valid = CreateVoiceTmfPrescriptionRequestSchema.parse({
      patientId: '550e8400-e29b-41d4-a716-446655440000',
      targetPhoneme: ' s ',
      repetitions: 3,
      minDurationSeconds: 10,
      maxDurationSeconds: 20,
      intervalSeconds: 5,
    });
    expect(valid.targetPhoneme).toBe('S');

    const invalid = CreateVoiceTmfPrescriptionRequestSchema.safeParse({
      patientId: '550e8400-e29b-41d4-a716-446655440000',
      targetPhoneme: 'A',
      repetitions: 3,
      minDurationSeconds: 20,
      maxDurationSeconds: 10,
      intervalSeconds: 5,
    });
    expect(invalid.success).toBe(false);
  });

  it('valida audioMimeType com codecs e exige par audioBase64 + audioMimeType', () => {
    expect(normalizeAudioMimeType('audio/webm;codecs=opus')).toBe('audio/webm');

    const ok = RecordVoiceTmfAttemptRequestSchema.safeParse({
      attemptNumber: 1,
      durationMs: 12400,
      audioBase64: 'AAAA',
      audioMimeType: 'audio/webm;codecs=opus',
    });
    expect(ok.success).toBe(true);

    const missingMime = RecordVoiceTmfAttemptRequestSchema.safeParse({
      attemptNumber: 1,
      durationMs: 12400,
      audioBase64: 'AAAA',
    });
    expect(missingMime.success).toBe(false);
  });
});
