import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  GameLevelConfigSchema,
  type AssignPatientPlanGamesRequest,
  type GameCatalogItem,
  type GameCatalogResponse,
  type GameDetailResponse,
  type UpsertAdminGameLevelRequest,
  type UpsertAdminGameRequest,
} from '@fono/shared';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CurrentAuthUser } from '../auth/decorators/current-user.decorator';

@Injectable()
export class GamesService {
  constructor(private readonly prisma: PrismaService) {}

  async listCatalog(actor: CurrentAuthUser): Promise<GameCatalogResponse> {
    if (actor.role === 'PACIENTE') {
      const patient = await this.prisma.patient.findFirst({
        where: { userId: actor.id, deletedAt: null },
        select: { id: true },
      });

      if (!patient) {
        return { items: [] };
      }

      const releasedGames = await this.prisma.game.findMany({
        where: {
          isActive: true,
          deletedAt: null,
          planReleases: {
            some: {
              removedAt: null,
              plan: {
                patientId: patient.id,
                status: 'ACTIVE',
                deletedAt: null,
              },
            },
          },
        },
        orderBy: { name: 'asc' },
        include: {
          _count: {
            select: { levels: { where: { isActive: true } } },
          },
        },
      });

      return { items: releasedGames.map((game) => this.mapCatalogItem(game)) };
    }

    const games = await this.prisma.game.findMany({
      where: { isActive: true, deletedAt: null },
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { levels: { where: { isActive: true } } },
        },
      },
    });

    return { items: games.map((game) => this.mapCatalogItem(game)) };
  }

  async getGameBySlug(
    actor: CurrentAuthUser,
    slug: string,
    patientIdQuery?: string,
  ): Promise<GameDetailResponse> {
    const game = await this.prisma.game.findFirst({
      where: { slug, isActive: true, deletedAt: null },
      include: {
        levels: {
          where: { isActive: true },
          orderBy: { levelNumber: 'asc' },
        },
      },
    });

    if (!game) {
      throw new NotFoundException('Jogo não encontrado ou indisponível.');
    }

    let completedLevelNumbers = new Set<number>();
    let sequentialUnlockRequired = false;

    if (actor.role === 'PACIENTE') {
      const patient = await this.prisma.patient.findFirst({
        where: { userId: actor.id, deletedAt: null },
        select: { id: true },
      });

      if (!patient) {
        throw new ForbiddenException('Perfil de paciente não encontrado.');
      }

      const release = await this.prisma.therapeuticPlanGame.findFirst({
        where: {
          gameId: game.id,
          removedAt: null,
          plan: {
            patientId: patient.id,
            status: 'ACTIVE',
            deletedAt: null,
          },
        },
      });

      if (!release) {
        throw new ForbiddenException('Este jogo não está liberado no seu plano terapêutico ativo.');
      }

      sequentialUnlockRequired = true;
      completedLevelNumbers = await this.getCompletedLevelNumbersForPatient(patient.id, game.id);
    } else if ((actor.role === 'PROFISSIONAL' || actor.role === 'AUTONOMO') && patientIdQuery) {
      await this.assertPatientBelongsToProfessional(actor.id, patientIdQuery);
      completedLevelNumbers = await this.getCompletedLevelNumbersForPatient(
        patientIdQuery,
        game.id,
      );
    } else {
      const completedSessions = await this.prisma.gameSession.findMany({
        where: {
          executedByUserId: actor.id,
          patientId: null,
          gameId: game.id,
          status: 'COMPLETED',
          deletedAt: null,
        },
        select: { level: { select: { levelNumber: true } } },
      });
      completedLevelNumbers = new Set(completedSessions.map((session) => session.level.levelNumber));
    }

    const levels = game.levels.map((level) => {
      const parsedConfig = GameLevelConfigSchema.parse(level.config);
      const isCompleted = completedLevelNumbers.has(level.levelNumber);
      const isUnlocked = sequentialUnlockRequired
        ? level.levelNumber === 1 || completedLevelNumbers.has(level.levelNumber - 1)
        : true;

      return {
        id: level.id,
        levelNumber: level.levelNumber,
        title: level.title,
        difficultyLabel: level.difficultyLabel,
        config: parsedConfig,
        isUnlocked,
        isCompleted,
      };
    });

    return {
      id: game.id,
      slug: game.slug,
      name: game.name,
      description: game.description,
      categoryLabel: game.categoryLabel,
      theme: game.theme,
      coverImagePath: game.coverImagePath,
      mechanicType: game.mechanicType,
      runtimeType: game.runtimeType,
      levelsCount: levels.length,
      externalUrl: game.externalUrl,
      levels,
    };
  }

  async upsertAdminGame(input: UpsertAdminGameRequest): Promise<GameCatalogItem> {
    const game = await this.prisma.game.upsert({
      where: { slug: input.slug },
      update: {
        name: input.name,
        description: input.description ?? null,
        categoryLabel: input.categoryLabel,
        theme: input.theme,
        coverImagePath: input.coverImagePath ?? null,
        mechanicType: input.mechanicType,
        runtimeType: input.runtimeType,
        externalUrl: input.externalUrl ?? null,
        isActive: input.isActive,
        deletedAt: null,
      },
      create: {
        slug: input.slug,
        name: input.name,
        description: input.description ?? null,
        categoryLabel: input.categoryLabel,
        theme: input.theme,
        coverImagePath: input.coverImagePath ?? null,
        mechanicType: input.mechanicType,
        runtimeType: input.runtimeType,
        externalUrl: input.externalUrl ?? null,
        isActive: input.isActive,
      },
      include: {
        _count: {
          select: { levels: { where: { isActive: true } } },
        },
      },
    });

    if (input.exerciseIds.length > 0) {
      await this.prisma.gameExercise.deleteMany({ where: { gameId: game.id } });
      await this.prisma.gameExercise.createMany({
        data: input.exerciseIds.map((exerciseId) => ({
          gameId: game.id,
          exerciseId,
        })),
        skipDuplicates: true,
      });
    }

    return this.mapCatalogItem(game);
  }

  async upsertAdminGameLevel(
    gameId: string,
    levelNumber: number,
    input: UpsertAdminGameLevelRequest,
  ) {
    if (!Number.isInteger(levelNumber) || levelNumber < 1) {
      throw new BadRequestException('Número de nível inválido.');
    }

    const game = await this.prisma.game.findFirst({
      where: { id: gameId, deletedAt: null },
      select: { id: true, mechanicType: true },
    });

    if (!game) {
      throw new NotFoundException('Jogo não encontrado.');
    }

    if (input.config.mechanicType !== game.mechanicType) {
      throw new BadRequestException(
        `A configuração do nível (${input.config.mechanicType}) não corresponde à mecânica do jogo (${game.mechanicType}).`,
      );
    }

    const validatedConfig = GameLevelConfigSchema.parse(input.config);

    return this.prisma.gameLevel.upsert({
      where: { gameId_levelNumber: { gameId, levelNumber } },
      update: {
        title: input.title,
        difficultyLabel: input.difficultyLabel,
        isActive: input.isActive,
        config: validatedConfig as unknown as Prisma.InputJsonValue,
      },
      create: {
        gameId,
        levelNumber,
        title: input.title,
        difficultyLabel: input.difficultyLabel,
        isActive: input.isActive,
        config: validatedConfig as unknown as Prisma.InputJsonValue,
      },
    });
  }

  async assignPlanGames(
    actor: CurrentAuthUser,
    planId: string,
    input: AssignPatientPlanGamesRequest,
  ): Promise<{ planId: string; releasedGameIds: string[] }> {
    const plan = await this.prisma.therapeuticPlan.findFirst({
      where: { id: planId, deletedAt: null },
      include: { professional: { select: { userId: true } } },
    });

    if (!plan) {
      throw new NotFoundException('Plano terapêutico não encontrado.');
    }

    if (actor.role === 'PROFISSIONAL' && plan.professional.userId !== actor.id) {
      throw new ForbiddenException('Você não possui permissão para alterar este plano terapêutico.');
    }

    const validGames = await this.prisma.game.findMany({
      where: { id: { in: input.gameIds }, deletedAt: null },
      select: { id: true },
    });

    if (validGames.length !== input.gameIds.length) {
      throw new BadRequestException('Um ou mais jogos informados não existem ou estão inativos.');
    }

    await this.prisma.therapeuticPlanGame.createMany({
      data: input.gameIds.map((gameId) => ({ planId, gameId })),
      skipDuplicates: true,
    });

    const releases = await this.prisma.therapeuticPlanGame.findMany({
      where: { planId, removedAt: null },
      select: { gameId: true },
    });

    return {
      planId,
      releasedGameIds: releases.map((release) => release.gameId),
    };
  }

  async assertPatientBelongsToProfessional(
    professionalUserId: string,
    patientId: string,
  ): Promise<{ id: string; name: string }> {
    const patient = await this.prisma.patient.findFirst({
      where: {
        id: patientId,
        deletedAt: null,
        professional: {
          userId: professionalUserId,
          deletedAt: null,
        },
      },
      select: { id: true, name: true },
    });

    if (!patient) {
      throw new ForbiddenException('Paciente não pertence à sua carteira ativa.');
    }

    return patient;
  }

  async getCompletedLevelNumbersForPatient(
    patientId: string,
    gameId: string,
  ): Promise<Set<number>> {
    const completedSessions = await this.prisma.gameSession.findMany({
      where: {
        patientId,
        gameId,
        status: 'COMPLETED',
        deletedAt: null,
      },
      select: { level: { select: { levelNumber: true } } },
    });

    return new Set(completedSessions.map((session) => session.level.levelNumber));
  }

  private mapCatalogItem(game: {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    categoryLabel: string;
    theme: GameCatalogItem['theme'];
    coverImagePath: string | null;
    mechanicType: GameCatalogItem['mechanicType'];
    runtimeType: GameCatalogItem['runtimeType'];
    _count: { levels: number };
  }): GameCatalogItem {
    return {
      id: game.id,
      slug: game.slug,
      name: game.name,
      description: game.description,
      categoryLabel: game.categoryLabel,
      theme: game.theme,
      coverImagePath: game.coverImagePath,
      mechanicType: game.mechanicType,
      runtimeType: game.runtimeType,
      levelsCount: game._count.levels,
    };
  }
}
