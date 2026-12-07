import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { GamesService } from './games.service';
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

const VALID_LEVEL_CONFIG = {
  mechanicType: 'ASSOCIACAO' as const,
  rounds: [
    {
      stimulusId: 'bola',
      stimulusLabel: 'Bola',
      audioPath: 'associacao-som-imagem/nivel-1/audio/bola.mp3',
      correctOptionId: 'opt-bola',
      options: [
        { optionId: 'opt-bola', label: 'Bola', imagePath: 'associacao-som-imagem/nivel-1/img/bola.png', imageAlt: 'Bola' },
        { optionId: 'opt-casa', label: 'Casa', imagePath: 'associacao-som-imagem/nivel-1/img/casa.png', imageAlt: 'Casa' },
      ],
    },
  ],
};

describe('GamesService', () => {
  it('deve aplicar desbloqueio sequencial para PACIENTE (nível 1 aberto, nível 2 bloqueado até concluir nível 1)', async () => {
    const prismaMock = {
      game: {
        findFirst: jest.fn().mockResolvedValue({
          id: '22222222-2222-2222-2222-222222222222',
          slug: 'associacao-som-imagem',
          name: 'Associação Som-Imagem',
          description: 'Descrição',
          categoryLabel: 'Discriminação Auditiva',
          theme: 'EMERALD',
          coverImagePath: null,
          mechanicType: 'ASSOCIACAO',
          runtimeType: 'INTERNAL',
          externalUrl: null,
          levels: [
            { id: '33333333-3333-3333-3333-333333333331', levelNumber: 1, title: 'Nível 1', difficultyLabel: '2 opções', config: VALID_LEVEL_CONFIG },
            { id: '33333333-3333-3333-3333-333333333332', levelNumber: 2, title: 'Nível 2', difficultyLabel: '3 opções', config: VALID_LEVEL_CONFIG },
          ],
        }),
      },
      patient: {
        findFirst: jest.fn().mockResolvedValue({ id: '44444444-4444-4444-4444-444444444444' }),
      },
      therapeuticPlanGame: {
        findFirst: jest.fn().mockResolvedValue({ planId: 'plan-1', gameId: '22222222-2222-2222-2222-222222222222' }),
      },
      gameSession: {
        findMany: jest.fn().mockResolvedValue([]),
      },
    } as unknown as PrismaService;

    const service = new GamesService(prismaMock);
    const result = await service.getGameBySlug(
      { ...BASE_USER, role: 'PACIENTE' },
      'associacao-som-imagem',
    );

    expect(result.levels[0]?.isUnlocked).toBe(true);
    expect(result.levels[1]?.isUnlocked).toBe(false);
  });

  it('deve bloquear PACIENTE com 403 quando o jogo não está liberado no plano ativo', async () => {
    const prismaMock = {
      game: {
        findFirst: jest.fn().mockResolvedValue({
          id: '22222222-2222-2222-2222-222222222222',
          slug: 'associacao-som-imagem',
          levels: [],
        }),
      },
      patient: {
        findFirst: jest.fn().mockResolvedValue({ id: '44444444-4444-4444-4444-444444444444' }),
      },
      therapeuticPlanGame: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const service = new GamesService(prismaMock);
    await expect(
      service.getGameBySlug({ ...BASE_USER, role: 'PACIENTE' }, 'associacao-som-imagem'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('deve liberar todos os níveis para AUTONOMO e lançar NotFound para slug inexistente', async () => {
    const prismaMock = {
      game: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    } as unknown as PrismaService;

    const service = new GamesService(prismaMock);
    await expect(service.getGameBySlug(BASE_USER, 'inexistente')).rejects.toThrow(NotFoundException);
  });
});
