import { ConflictException, ForbiddenException } from '@nestjs/common';
import { GameSessionsService } from './game-sessions.service';
import type { GamesService } from './games.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { CurrentAuthUser } from '../auth/decorators/current-user.decorator';

const BASE_USER: CurrentAuthUser = {
  id: '11111111-1111-1111-1111-111111111111',
  firebaseUid: 'fb-uid-1',
  name: 'Usuário Teste',
  email: 'teste@fonogames.local',
  emailVerified: true,
  role: 'AUTONOMO',
  status: 'ACTIVE',
  mustChangePassword: false,
  mfaRequired: false,
  mfaEnabled: false,
  mfaVerifiedForCurrentLogin: false,
  firebaseAuthTime: 1700000000,
  nextStep: 'READY',
  lastLoginAt: null,
};

describe('GameSessionsService', () => {
  it('deve impedir tentativa duplicada por (sessionId, sequenceOrder) de forma idempotente', async () => {
    const existingAttempt = {
      id: 'aaaa1111-1111-1111-1111-111111111111',
      sessionId: 'bbbb1111-1111-1111-1111-111111111111',
      sequenceOrder: 1,
      roundNumber: 1,
      stimulusId: 'bola',
      stimulusLabel: 'Bola',
      selectedOptionId: 'opt-bola',
      selectedOptionLabel: 'Bola',
      isCorrect: true,
      reactionTimeMs: 1200,
      createdAt: new Date('2026-12-06T12:00:00.000Z'),
    };

    const prismaMock = {
      gameSession: {
        findFirst: jest.fn().mockResolvedValue({
          id: existingAttempt.sessionId,
          executedByUserId: BASE_USER.id,
          status: 'IN_PROGRESS',
        }),
      },
      gameSessionAttempt: {
        findUnique: jest.fn().mockResolvedValue(existingAttempt),
        create: jest.fn(),
      },
    } as unknown as PrismaService;

    const service = new GameSessionsService(prismaMock, {} as GamesService);
    const result = await service.recordAttempt(BASE_USER, existingAttempt.sessionId, {
      sequenceOrder: 1,
      roundNumber: 1,
      stimulusId: 'bola',
      stimulusLabel: 'Bola',
      selectedOptionId: 'opt-bola',
      selectedOptionLabel: 'Bola',
      isCorrect: true,
      reactionTimeMs: 1200,
    });

    expect(result.created).toBe(false);
    expect(result.attempt.id).toBe(existingAttempt.id);
    expect(prismaMock.gameSessionAttempt.create).not.toHaveBeenCalled();
  });

  it('deve encerrar sessão como ABANDONED com 0 tentativas retornando accuracyPercentage = 0', async () => {
    const startedAt = new Date('2026-12-06T12:00:00.000Z');
    const sessionRecord = {
      id: 'bbbb1111-1111-1111-1111-111111111111',
      gameId: '22222222-2222-2222-2222-222222222222',
      levelId: '33333333-3333-3333-3333-333333333331',
      patientId: null,
      executedByUserId: BASE_USER.id,
      origin: 'TESTE_PROFISSIONAL_AUTONOMO' as const,
      status: 'IN_PROGRESS' as const,
      startedAt,
      endedAt: null,
      correctCount: 0,
      errorCount: 0,
      totalAttempts: 0,
      durationSeconds: 0,
      accuracyPercentage: 0,
      game: { name: 'Associação Som-Imagem', slug: 'associacao-som-imagem' },
      level: { levelNumber: 1, title: 'Nível 1' },
      patient: null,
    };

    const prismaMock = {
      gameSession: {
        findFirst: jest.fn().mockResolvedValue(sessionRecord),
        update: jest.fn().mockResolvedValue({
          ...sessionRecord,
          status: 'ABANDONED',
          endedAt: new Date('2026-12-06T12:00:30.000Z'),
          durationSeconds: 30,
          accuracyPercentage: 0,
        }),
      },
      gameSessionAttempt: {
        findMany: jest.fn().mockResolvedValue([]),
      },
    } as unknown as PrismaService;

    const service = new GameSessionsService(prismaMock, {} as GamesService);
    const result = await service.finishSession(BASE_USER, sessionRecord.id, {
      status: 'ABANDONED',
    });

    expect(result.status).toBe('ABANDONED');
    expect(result.totalAttempts).toBe(0);
    expect(result.accuracyPercentage).toBe(0);
  });

  it('nunca deve sobrescrever uma sessão já COMPLETED quando receber ABANDONED tardio', async () => {
    const completedSession = {
      id: 'bbbb1111-1111-1111-1111-111111111111',
      gameId: '22222222-2222-2222-2222-222222222222',
      levelId: '33333333-3333-3333-3333-333333333331',
      patientId: null,
      executedByUserId: BASE_USER.id,
      origin: 'TESTE_PROFISSIONAL_AUTONOMO' as const,
      status: 'COMPLETED' as const,
      startedAt: new Date('2026-12-06T12:00:00.000Z'),
      endedAt: new Date('2026-12-06T12:01:00.000Z'),
      correctCount: 5,
      errorCount: 1,
      totalAttempts: 6,
      durationSeconds: 60,
      accuracyPercentage: 83.33,
      game: { name: 'Associação Som-Imagem', slug: 'associacao-som-imagem' },
      level: { levelNumber: 1, title: 'Nível 1' },
      patient: null,
    };

    const prismaMock = {
      gameSession: {
        findFirst: jest.fn().mockResolvedValue(completedSession),
        update: jest.fn(),
      },
    } as unknown as PrismaService;

    const service = new GameSessionsService(prismaMock, {} as GamesService);
    const result = await service.finishSession(BASE_USER, completedSession.id, {
      status: 'ABANDONED',
    });

    expect(result.status).toBe('COMPLETED');
    expect(prismaMock.gameSession.update).not.toHaveBeenCalled();
  });

  it('deve rejeitar com 403 quando PROFISSIONAL tentar iniciar sessão para paciente fora da sua carteira', async () => {
    const prismaMock = {
      gameLevel: {
        findFirst: jest.fn().mockResolvedValue({
          id: '33333333-3333-3333-3333-333333333331',
          gameId: '22222222-2222-2222-2222-222222222222',
          levelNumber: 1,
        }),
      },
    } as unknown as PrismaService;

    const gamesServiceMock = {
      assertPatientBelongsToProfessional: jest
        .fn()
        .mockRejectedValue(new ForbiddenException('Paciente não pertence à sua carteira ativa.')),
    } as unknown as GamesService;

    const service = new GameSessionsService(prismaMock, gamesServiceMock);
    await expect(
      service.startSession(
        { ...BASE_USER, role: 'PROFISSIONAL' },
        {
          gameId: '22222222-2222-2222-2222-222222222222',
          levelId: '33333333-3333-3333-3333-333333333331',
          patientId: '99999999-9999-9999-9999-999999999999',
        },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('deve rejeitar com 403 quando PACIENTE tentar iniciar nível 2 sem ter concluído o nível 1', async () => {
    const prismaMock = {
      gameLevel: {
        findFirst: jest.fn().mockResolvedValue({
          id: '33333333-3333-3333-3333-333333333332',
          gameId: '22222222-2222-2222-2222-222222222222',
          levelNumber: 2,
        }),
      },
      patient: {
        findFirst: jest.fn().mockResolvedValue({ id: '44444444-4444-4444-4444-444444444444' }),
      },
      therapeuticPlanGame: {
        findFirst: jest.fn().mockResolvedValue({ planId: 'plan-1', gameId: '22222222-2222-2222-2222-222222222222' }),
      },
    } as unknown as PrismaService;

    const gamesServiceMock = {
      getCompletedLevelNumbersForPatient: jest.fn().mockResolvedValue(new Set<number>()),
    } as unknown as GamesService;

    const service = new GameSessionsService(prismaMock, gamesServiceMock);
    await expect(
      service.startSession(
        { ...BASE_USER, role: 'PACIENTE' },
        {
          gameId: '22222222-2222-2222-2222-222222222222',
          levelId: '33333333-3333-3333-3333-333333333332',
        },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('deve lançar 409 Conflict ao tentar gravar tentativa em sessão já encerrada', async () => {
    const prismaMock = {
      gameSession: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'bbbb1111-1111-1111-1111-111111111111',
          executedByUserId: BASE_USER.id,
          status: 'COMPLETED',
        }),
      },
    } as unknown as PrismaService;

    const service = new GameSessionsService(prismaMock, {} as GamesService);
    await expect(
      service.recordAttempt(BASE_USER, 'bbbb1111-1111-1111-1111-111111111111', {
        sequenceOrder: 2,
        roundNumber: 1,
        stimulusId: 'bola',
        stimulusLabel: 'Bola',
        selectedOptionId: 'opt-bola',
        selectedOptionLabel: 'Bola',
        isCorrect: true,
        reactionTimeMs: 900,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('aciona notificação de meta concluída ao finalizar sessão CASA_REMOTO como COMPLETED sem quebrar em caso de erro de push', async () => {
    const startedAt = new Date('2026-12-22T12:00:00.000Z');
    const sessionRecord = {
      id: 'bbbb1111-1111-1111-1111-111111111112',
      gameId: '22222222-2222-2222-2222-222222222222',
      levelId: '33333333-3333-3333-3333-333333333331',
      patientId: '44444444-4444-4444-4444-444444444444',
      executedByUserId: BASE_USER.id,
      origin: 'CASA_REMOTO' as const,
      status: 'IN_PROGRESS' as const,
      startedAt,
      endedAt: null,
      correctCount: 0,
      errorCount: 0,
      totalAttempts: 0,
      durationSeconds: 0,
      accuracyPercentage: 0,
      game: { name: 'Associação Som-Imagem', slug: 'associacao-som-imagem' },
      level: { levelNumber: 1, title: 'Nível 1' },
      patient: { name: 'Paciente Teste' },
    };

    const prismaMock = {
      gameSession: {
        findFirst: jest.fn().mockResolvedValue(sessionRecord),
        update: jest.fn().mockResolvedValue({
          ...sessionRecord,
          status: 'COMPLETED',
          endedAt: new Date('2026-12-22T12:01:00.000Z'),
          durationSeconds: 60,
          accuracyPercentage: 100,
        }),
      },
      gameSessionAttempt: {
        findMany: jest.fn().mockResolvedValue([{ isCorrect: true }]),
      },
    } as unknown as PrismaService;

    const notifyMock = jest.fn().mockRejectedValue(new Error('FCM indisponível'));
    const service = new GameSessionsService(
      prismaMock,
      {} as GamesService,
      { notifyWeeklyGoalCompletedIfNeeded: notifyMock } as never,
    );

    const result = await service.finishSession(BASE_USER, sessionRecord.id, {
      status: 'COMPLETED',
    });

    expect(result.status).toBe('COMPLETED');
    expect(notifyMock).toHaveBeenCalledWith(
      '44444444-4444-4444-4444-444444444444',
      expect.any(Date),
    );
  });
});
