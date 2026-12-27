import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { CurrentAuthUser } from '../auth/decorators/current-user.decorator';
import type { PrismaService } from '../prisma/prisma.service';
import { VoiceTmfService } from './voice-tmf.service';

const PROFESSIONAL_USER: CurrentAuthUser = {
  id: '11111111-1111-4111-8111-111111111111',
  firebaseUid: 'uid-prof',
  email: 'fono@tera.com',
  name: 'Dra. Carla',
  role: 'PROFISSIONAL',
  status: 'ACTIVE',
  emailVerified: true,
  mustChangePassword: false,
  mfaEnabled: true,
  mfaRequired: false,
  mfaVerifiedForCurrentLogin: true,
  firebaseAuthTime: 1000,
  nextStep: 'READY',
  lastLoginAt: null,
};

const PATIENT_USER: CurrentAuthUser = {
  id: '22222222-2222-4222-8222-222222222222',
  firebaseUid: 'uid-pac',
  email: 'pac@tera.com',
  name: 'Lucas',
  role: 'PACIENTE',
  status: 'ACTIVE',
  emailVerified: true,
  mustChangePassword: false,
  mfaEnabled: false,
  mfaRequired: false,
  mfaVerifiedForCurrentLogin: true,
  firebaseAuthTime: 1000,
  nextStep: 'READY',
  lastLoginAt: null,
};

const OTHER_PROF_USER: CurrentAuthUser = {
  ...PROFESSIONAL_USER,
  id: '99999999-9999-4999-8999-999999999999',
  firebaseUid: 'uid-other',
};

describe('VoiceTmfService', () => {
  const now = new Date('2026-12-27T12:00:00.000Z');

  interface PrismaMockShape {
    patient: { findFirst: jest.Mock };
    professional: { findFirst: jest.Mock };
    voiceTmfPrescription: {
      updateMany: jest.Mock;
      create: jest.Mock;
      findFirst: jest.Mock;
      findUnique: jest.Mock;
    };
    voiceTmfSession: {
      create: jest.Mock;
      findFirst: jest.Mock;
      update: jest.Mock;
      findMany: jest.Mock;
    };
    voiceTmfAttempt: {
      upsert: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
    };
    $transaction: jest.Mock;
  }

  function createPrismaMock(): PrismaMockShape {
    const prisma: PrismaMockShape = {
      patient: { findFirst: jest.fn() },
      professional: { findFirst: jest.fn() },
      voiceTmfPrescription: {
        updateMany: jest.fn(),
        create: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
      },
      voiceTmfSession: {
        create: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
      },
      voiceTmfAttempt: {
        upsert: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
      $transaction: jest.fn(),
    };
    prisma.$transaction.mockImplementation((cb: (tx: PrismaMockShape) => Promise<unknown>) =>
      cb(prisma),
    );
    return prisma;
  }

  it('impede que PACIENTE crie ou altere prescrição', async () => {
    const prisma = createPrismaMock();
    const service = new VoiceTmfService(prisma as unknown as PrismaService);

    await expect(
      service.upsertPrescription(PATIENT_USER, {
        patientId: '33333333-3333-4333-8333-333333333333',
        targetPhoneme: 'A',
        repetitions: 3,
        minDurationSeconds: 8,
        maxDurationSeconds: 20,
        intervalSeconds: 5,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('desativa prescrições anteriores e salva nova prescrição ativa para o paciente do profissional', async () => {
    const prisma = createPrismaMock();
    prisma.patient.findFirst.mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333333',
      userId: PATIENT_USER.id,
      professionalId: '44444444-4444-4444-8444-444444444444',
      name: 'Lucas',
    });
    prisma.professional.findFirst.mockResolvedValue({
      id: '44444444-4444-4444-8444-444444444444',
    });
    prisma.voiceTmfPrescription.create.mockResolvedValue({
      id: '55555555-5555-4555-8555-555555555555',
      patientId: '33333333-3333-4333-8333-333333333333',
      professionalId: '44444444-4444-4444-8444-444444444444',
      targetPhoneme: 'S',
      repetitions: 3,
      minDurationSeconds: 10,
      maxDurationSeconds: 20,
      intervalSeconds: 5,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    const service = new VoiceTmfService(prisma as unknown as PrismaService);
    const result = await service.upsertPrescription(PROFESSIONAL_USER, {
      patientId: '33333333-3333-4333-8333-333333333333',
      targetPhoneme: 'S',
      repetitions: 3,
      minDurationSeconds: 10,
      maxDurationSeconds: 20,
      intervalSeconds: 5,
    });

    expect(prisma.voiceTmfPrescription.updateMany).toHaveBeenCalledWith({
      where: { patientId: '33333333-3333-4333-8333-333333333333', isActive: true },
      data: { isActive: false },
    });
    expect(result.targetPhoneme).toBe('S');
    expect(result.isActive).toBe(true);
  });

  it('usa exclusivamente a prescrição ativa quando PACIENTE inicia sessão (ignora overrides)', async () => {
    const prisma = createPrismaMock();
    prisma.patient.findFirst.mockResolvedValue({ id: '33333333-3333-4333-8333-333333333333' });
    prisma.voiceTmfPrescription.findFirst.mockResolvedValue({
      id: '55555555-5555-4555-8555-555555555555',
      patientId: '33333333-3333-4333-8333-333333333333',
      targetPhoneme: 'A',
      repetitions: 3,
      minDurationSeconds: 8,
      maxDurationSeconds: 15,
      intervalSeconds: 5,
    });
    prisma.voiceTmfSession.create.mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        id: '66666666-6666-4666-8666-666666666666',
        ...data,
        startedAt: now,
      }),
    );

    const service = new VoiceTmfService(prisma as unknown as PrismaService);
    const result = await service.startSession(PATIENT_USER, {
      targetPhoneme: 'Z',
      repetitions: 9,
      minDurationSeconds: 1,
      maxDurationSeconds: 1,
      intervalSeconds: 0,
    });

    expect(result.origin).toBe('CASA_REMOTO');
    expect(result.targetPhoneme).toBe('A');
    expect(result.repetitions).toBe(3);
    expect(result.minDurationSeconds).toBe(8);
    expect(result.maxDurationSeconds).toBe(15);
  });

  it('calcula status BELOW_MIN / WITHIN_RANGE / ABOVE_MAX e estatísticas no finishSession', async () => {
    const prisma = createPrismaMock();
    prisma.voiceTmfSession.findFirst.mockResolvedValue({
      id: '66666666-6666-4666-8666-666666666666',
      prescriptionId: null,
      patientId: '33333333-3333-4333-8333-333333333333',
      patient: {
        id: '33333333-3333-4333-8333-333333333333',
        name: 'Lucas',
        userId: PATIENT_USER.id,
        professionalId: '44444444-4444-4444-8444-444444444444',
      },
      executedByUserId: PATIENT_USER.id,
      origin: 'CASA_REMOTO',
      status: 'IN_PROGRESS',
      targetPhoneme: 'A',
      repetitions: 3,
      minDurationSeconds: 8,
      maxDurationSeconds: 15,
      intervalSeconds: 5,
      startedAt: now,
      endedAt: null,
      averageDurationMs: 0,
      minRecordedMs: 0,
      maxRecordedMs: 0,
      belowMinCount: 0,
      withinRangeCount: 0,
      aboveMaxCount: 0,
    });

    prisma.voiceTmfAttempt.upsert.mockImplementation(
      async ({ create }: { create: Record<string, unknown> }) => ({
        id: '77777777-7777-4777-8777-777777777777',
        sessionId: create.sessionId,
        attemptNumber: create.attemptNumber,
        durationMs: create.durationMs,
        evaluationStatus: create.evaluationStatus,
        audioMimeType: create.audioMimeType,
        audioSizeBytes: create.audioSizeBytes,
        createdAt: now,
      }),
    );

    const service = new VoiceTmfService(prisma as unknown as PrismaService);
    const attempt = await service.recordAttempt(PATIENT_USER, '66666666-6666-4666-8666-666666666666', {
      attemptNumber: 1,
      durationMs: 6500,
      audioBase64: Buffer.from('fake-audio').toString('base64'),
      audioMimeType: 'audio/webm;codecs=opus',
    });

    expect(attempt.evaluationStatus).toBe('BELOW_MIN');
    expect(attempt.hasAudio).toBe(true);
    expect(attempt.audioMimeType).toBe('audio/webm');

    prisma.voiceTmfAttempt.findMany.mockResolvedValue([
      { ...attempt, createdAt: now, attemptNumber: 1, durationMs: 6500, evaluationStatus: 'BELOW_MIN' },
      { ...attempt, createdAt: now, attemptNumber: 2, durationMs: 12000, evaluationStatus: 'WITHIN_RANGE' },
      { ...attempt, createdAt: now, attemptNumber: 3, durationMs: 17500, evaluationStatus: 'ABOVE_MAX' },
    ]);
    prisma.voiceTmfSession.update.mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        id: '66666666-6666-4666-8666-666666666666',
        prescriptionId: null,
        patientId: '33333333-3333-4333-8333-333333333333',
        patient: {
          id: '33333333-3333-4333-8333-333333333333',
          name: 'Lucas',
          userId: PATIENT_USER.id,
          professionalId: '44444444-4444-4444-8444-444444444444',
        },
        executedByUserId: PATIENT_USER.id,
        origin: 'CASA_REMOTO',
        targetPhoneme: 'A',
        repetitions: 3,
        minDurationSeconds: 8,
        maxDurationSeconds: 15,
        intervalSeconds: 5,
        startedAt: now,
        ...data,
      }),
    );

    const summary = await service.finishSession(
      PATIENT_USER,
      '66666666-6666-4666-8666-666666666666',
      { status: 'COMPLETED' },
    );

    expect(summary.averageDurationMs).toBe(12000);
    expect(summary.minRecordedMs).toBe(6500);
    expect(summary.maxRecordedMs).toBe(17500);
    expect(summary.belowMinCount).toBe(1);
    expect(summary.withinRangeCount).toBe(1);
    expect(summary.aboveMaxCount).toBe(1);
  });

  it('bloqueia acesso ao áudio por profissional que não é dono do paciente e retorna 404 sem áudio', async () => {
    const prisma = createPrismaMock();
    prisma.voiceTmfAttempt.findUnique.mockResolvedValue({
      id: '77777777-7777-4777-8777-777777777777',
      sessionId: '66666666-6666-4666-8666-666666666666',
      attemptNumber: 1,
      audioData: Buffer.from('audio-bytes'),
      audioMimeType: 'audio/webm',
      audioSizeBytes: 11,
    });
    prisma.voiceTmfSession.findFirst.mockResolvedValue({
      id: '66666666-6666-4666-8666-666666666666',
      executedByUserId: PATIENT_USER.id,
      patient: {
        id: '33333333-3333-4333-8333-333333333333',
        name: 'Lucas',
        userId: PATIENT_USER.id,
        professionalId: '44444444-4444-4444-8444-444444444444',
      },
      _count: { attempts: 1 },
    });
    prisma.professional.findFirst.mockResolvedValue({
      id: '88888888-8888-4888-8888-888888888888',
    });

    const service = new VoiceTmfService(prisma as unknown as PrismaService);
    await expect(
      service.getAttemptAudio(OTHER_PROF_USER, '77777777-7777-4777-8777-777777777777'),
    ).rejects.toBeInstanceOf(ForbiddenException);

    prisma.voiceTmfAttempt.findUnique.mockResolvedValue({
      id: '77777777-7777-4777-8777-777777777777',
      sessionId: '66666666-6666-4666-8666-666666666666',
      attemptNumber: 1,
      audioData: null,
      audioMimeType: null,
      audioSizeBytes: 0,
    });
    await expect(
      service.getAttemptAudio(PATIENT_USER, '77777777-7777-4777-8777-777777777777'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
