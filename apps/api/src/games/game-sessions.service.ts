import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import type {
  FinishGameSessionRequest,
  GameAttemptResponse,
  GameSessionDetail,
  GameSessionHistoryResponse,
  GameSessionOrigin,
  GameSessionSummary,
  RecordGameAttemptRequest,
  StartGameSessionRequest,
  StartGameSessionResponse,
} from '@fono/shared';
import { PrismaService } from '../prisma/prisma.service';
import { StructuredLoggerService } from '../common/logger/structured-logger.service';
import type { CurrentAuthUser } from '../auth/decorators/current-user.decorator';
import { NotificationsService } from '../notifications/notifications.service';
import { GamesService } from './games.service';

@Injectable()
export class GameSessionsService {
  private readonly logger = new StructuredLoggerService();

  constructor(
    private readonly prisma: PrismaService,
    private readonly gamesService: GamesService,
    @Optional() private readonly notificationsService?: NotificationsService,
  ) {}

  async startSession(
    actor: CurrentAuthUser,
    input: StartGameSessionRequest,
  ): Promise<StartGameSessionResponse> {
    const level = await this.prisma.gameLevel.findFirst({
      where: {
        id: input.levelId,
        gameId: input.gameId,
        isActive: true,
        game: { isActive: true, deletedAt: null },
      },
      select: {
        id: true,
        gameId: true,
        levelNumber: true,
      },
    });

    if (!level) {
      throw new NotFoundException('Jogo ou nível não encontrado ou inativo.');
    }

    let resolvedPatientId: string | null = null;
    let resolvedOrigin: GameSessionOrigin;

    if (actor.role === 'PACIENTE') {
      const patient = await this.prisma.patient.findFirst({
        where: { userId: actor.id, deletedAt: null },
        select: { id: true },
      });

      if (!patient) {
        throw new ForbiddenException('Perfil de paciente não encontrado.');
      }

      if (input.patientId && input.patientId !== patient.id) {
        throw new ForbiddenException('Paciente não pode iniciar sessão em nome de outro paciente.');
      }

      const planRelease = await this.prisma.therapeuticPlanGame.findFirst({
        where: {
          gameId: level.gameId,
          removedAt: null,
          plan: {
            patientId: patient.id,
            status: 'ACTIVE',
            deletedAt: null,
          },
        },
      });

      if (!planRelease) {
        throw new ForbiddenException('Este jogo não está liberado no seu plano terapêutico ativo.');
      }

      if (level.levelNumber > 1) {
        const completedLevels = await this.gamesService.getCompletedLevelNumbersForPatient(
          patient.id,
          level.gameId,
        );
        if (!completedLevels.has(level.levelNumber - 1)) {
          throw new ForbiddenException(
            'Conclua o nível anterior para desbloquear este nível.',
          );
        }
      }

      resolvedPatientId = patient.id;
      resolvedOrigin = 'CASA_REMOTO';
    } else if (actor.role === 'PROFISSIONAL' || actor.role === 'AUTONOMO') {
      if (input.patientId) {
        await this.gamesService.assertPatientBelongsToProfessional(actor.id, input.patientId);
        resolvedPatientId = input.patientId;
        resolvedOrigin = 'CLINICA_PRESENCIAL';
      } else {
        resolvedPatientId = null;
        resolvedOrigin = 'TESTE_PROFISSIONAL_AUTONOMO';
      }
    } else if (actor.role === 'ADMIN') {
      if (input.patientId) {
        throw new ForbiddenException('Este perfil não pode gravar sessões vinculadas a pacientes.');
      }
      resolvedPatientId = null;
      resolvedOrigin = 'TESTE_PROFISSIONAL_AUTONOMO';
    } else {
      throw new ForbiddenException('Perfil não autorizado a executar partidas.');
    }

    const session = await this.prisma.gameSession.create({
      data: {
        patientId: resolvedPatientId,
        executedByUserId: actor.id,
        gameId: level.gameId,
        levelId: level.id,
        origin: resolvedOrigin,
        status: 'IN_PROGRESS',
      },
    });

    return {
      sessionId: session.id,
      gameId: session.gameId,
      levelId: session.levelId,
      patientId: session.patientId,
      origin: session.origin,
      status: 'IN_PROGRESS',
      startedAt: session.startedAt.toISOString(),
    };
  }

  async recordAttempt(
    actor: CurrentAuthUser,
    sessionId: string,
    input: RecordGameAttemptRequest,
  ): Promise<{ attempt: GameAttemptResponse; created: boolean }> {
    const session = await this.prisma.gameSession.findFirst({
      where: { id: sessionId, deletedAt: null },
      select: { id: true, executedByUserId: true, status: true },
    });

    if (!session) {
      throw new NotFoundException('Sessão de jogo não encontrada.');
    }

    if (session.executedByUserId !== actor.id) {
      throw new ForbiddenException('Você não possui permissão para gravar nesta sessão.');
    }

    if (session.status !== 'IN_PROGRESS') {
      throw new ConflictException('A sessão já foi encerrada e não aceita novas tentativas.');
    }

    const existing = await this.prisma.gameSessionAttempt.findUnique({
      where: {
        sessionId_sequenceOrder: {
          sessionId,
          sequenceOrder: input.sequenceOrder,
        },
      },
    });

    if (existing) {
      return { attempt: this.mapAttempt(existing), created: false };
    }

    const attempt = await this.prisma.gameSessionAttempt.create({
      data: {
        sessionId,
        sequenceOrder: input.sequenceOrder,
        roundNumber: input.roundNumber,
        stimulusId: input.stimulusId,
        stimulusLabel: input.stimulusLabel,
        selectedOptionId: input.selectedOptionId,
        selectedOptionLabel: input.selectedOptionLabel,
        isCorrect: input.isCorrect,
        reactionTimeMs: input.reactionTimeMs,
      },
    });

    return { attempt: this.mapAttempt(attempt), created: true };
  }

  async finishSession(
    actor: CurrentAuthUser,
    sessionId: string,
    input: FinishGameSessionRequest,
  ): Promise<GameSessionSummary> {
    const session = await this.prisma.gameSession.findFirst({
      where: { id: sessionId, deletedAt: null },
      include: {
        game: { select: { name: true, slug: true } },
        level: { select: { levelNumber: true, title: true } },
        patient: { select: { name: true } },
      },
    });

    if (!session) {
      throw new NotFoundException('Sessão de jogo não encontrada.');
    }

    if (session.executedByUserId !== actor.id) {
      throw new ForbiddenException('Você não possui permissão para encerrar esta sessão.');
    }

    // Estados terminais: nunca rebaixa COMPLETED para ABANDONED e garante idempotência
    if (session.status === 'COMPLETED') {
      return this.mapSummary(session);
    }

    if (session.status === 'ABANDONED' && input.status === 'ABANDONED') {
      return this.mapSummary(session);
    }

    if (session.status === 'ABANDONED' && input.status === 'COMPLETED') {
      throw new ConflictException('Sessão já encerrada como abandonada.');
    }

    const attempts = await this.prisma.gameSessionAttempt.findMany({
      where: { sessionId },
      select: { isCorrect: true },
    });

    const correctCount = attempts.filter((attempt) => attempt.isCorrect).length;
    const errorCount = attempts.length - correctCount;
    const totalAttempts = attempts.length;
    const accuracyPercentage =
      totalAttempts > 0 ? Number(((correctCount / totalAttempts) * 100).toFixed(2)) : 0;

    const endedAt = new Date();
    const durationSeconds = Math.max(
      0,
      Math.floor((endedAt.getTime() - session.startedAt.getTime()) / 1000),
    );

    const updated = await this.prisma.gameSession.update({
      where: { id: sessionId },
      data: {
        status: input.status,
        endedAt,
        correctCount,
        errorCount,
        totalAttempts,
        durationSeconds,
        accuracyPercentage,
      },
      include: {
        game: { select: { name: true, slug: true } },
        level: { select: { levelNumber: true, title: true } },
        patient: { select: { name: true } },
      },
    });

    if (
      updated.origin === 'CASA_REMOTO' &&
      updated.status === 'COMPLETED' &&
      updated.patientId &&
      this.notificationsService
    ) {
      try {
        await this.notificationsService.notifyWeeklyGoalCompletedIfNeeded(
          updated.patientId,
          endedAt,
        );
      } catch (error) {
        this.logger.warn(
          {
            event: 'weekly_goal_completed_hook_failed',
            patientId: updated.patientId,
            message: error instanceof Error ? error.message : 'unknown_error',
          },
          'GameSessionsService',
        );
      }
    }

    return this.mapSummary(updated);
  }

  async listHistory(
    actor: CurrentAuthUser,
    patientIdQuery?: string,
    limit = 20,
  ): Promise<GameSessionHistoryResponse> {
    const safeLimit = Math.min(Math.max(1, limit), 50);

    let whereFilter: {
      deletedAt: null;
      patientId?: string | null;
      executedByUserId?: string;
      origin?: GameSessionOrigin;
    };

    if (actor.role === 'PROFISSIONAL' || actor.role === 'AUTONOMO') {
      if (patientIdQuery) {
        await this.gamesService.assertPatientBelongsToProfessional(actor.id, patientIdQuery);
        whereFilter = { deletedAt: null, patientId: patientIdQuery };
      } else {
        whereFilter = {
          deletedAt: null,
          executedByUserId: actor.id,
          patientId: null,
          origin: 'TESTE_PROFISSIONAL_AUTONOMO',
        };
      }
    } else if (actor.role === 'PACIENTE') {
      const patient = await this.prisma.patient.findFirst({
        where: { userId: actor.id, deletedAt: null },
        select: { id: true },
      });
      if (!patient) {
        return { items: [] };
      }
      if (patientIdQuery && patientIdQuery !== patient.id) {
        throw new ForbiddenException('Acesso negado ao histórico de outro paciente.');
      }
      whereFilter = { deletedAt: null, patientId: patient.id };
    } else if (actor.role === 'ADMIN') {
      if (patientIdQuery) {
        throw new ForbiddenException('Este perfil não acessa histórico clínico de pacientes.');
      }
      whereFilter = { deletedAt: null, executedByUserId: actor.id, patientId: null };
    } else {
      throw new BadRequestException('Histórico clínico não aplicável a este perfil.');
    }

    const sessions = await this.prisma.gameSession.findMany({
      where: whereFilter,
      orderBy: { startedAt: 'desc' },
      take: safeLimit,
      include: {
        game: { select: { name: true, slug: true } },
        level: { select: { levelNumber: true, title: true } },
        patient: { select: { name: true } },
      },
    });

    return { items: sessions.map((session) => this.mapSummary(session)) };
  }

  async getSessionDetail(actor: CurrentAuthUser, sessionId: string): Promise<GameSessionDetail> {
    const session = await this.prisma.gameSession.findFirst({
      where: { id: sessionId, deletedAt: null },
      include: {
        game: { select: { name: true, slug: true } },
        level: { select: { levelNumber: true, title: true } },
        patient: { select: { name: true, userId: true, professional: { select: { userId: true } } } },
        attempts: { orderBy: { sequenceOrder: 'asc' } },
      },
    });

    if (!session) {
      throw new NotFoundException('Sessão de jogo não encontrada.');
    }

    const isOwner = session.executedByUserId === actor.id;
    const isPatientOwner = actor.role === 'PACIENTE' && session.patient?.userId === actor.id;
    const isResponsibleProfessional =
      (actor.role === 'PROFISSIONAL' || actor.role === 'AUTONOMO') &&
      session.patient?.professional.userId === actor.id;

    if (!isOwner && !isPatientOwner && !isResponsibleProfessional) {
      throw new ForbiddenException('Você não possui permissão para visualizar esta sessão.');
    }

    return {
      ...this.mapSummary(session),
      attempts: session.attempts.map((attempt) => this.mapAttempt(attempt)),
    };
  }

  private mapAttempt(attempt: {
    id: string;
    sessionId: string;
    sequenceOrder: number;
    roundNumber: number;
    stimulusId: string;
    stimulusLabel: string;
    selectedOptionId: string;
    selectedOptionLabel: string;
    isCorrect: boolean;
    reactionTimeMs: number;
    createdAt: Date;
  }): GameAttemptResponse {
    return {
      id: attempt.id,
      sessionId: attempt.sessionId,
      sequenceOrder: attempt.sequenceOrder,
      roundNumber: attempt.roundNumber,
      stimulusId: attempt.stimulusId,
      stimulusLabel: attempt.stimulusLabel,
      selectedOptionId: attempt.selectedOptionId,
      selectedOptionLabel: attempt.selectedOptionLabel,
      isCorrect: attempt.isCorrect,
      reactionTimeMs: attempt.reactionTimeMs,
      createdAt: attempt.createdAt.toISOString(),
    };
  }

  private mapSummary(session: {
    id: string;
    gameId: string;
    levelId: string;
    patientId: string | null;
    origin: GameSessionOrigin;
    status: GameSessionSummary['status'];
    startedAt: Date;
    endedAt: Date | null;
    correctCount: number;
    errorCount: number;
    totalAttempts: number;
    durationSeconds: number;
    accuracyPercentage: unknown;
    game: { name: string; slug: string };
    level: { levelNumber: number; title: string };
    patient: { name: string } | null;
  }): GameSessionSummary {
    return {
      id: session.id,
      gameId: session.gameId,
      gameName: session.game.name,
      gameSlug: session.game.slug,
      levelId: session.levelId,
      levelNumber: session.level.levelNumber,
      levelTitle: session.level.title,
      patientId: session.patientId,
      patientName: session.patient?.name ?? null,
      origin: session.origin,
      status: session.status,
      startedAt: session.startedAt.toISOString(),
      endedAt: session.endedAt ? session.endedAt.toISOString() : null,
      correctCount: session.correctCount,
      errorCount: session.errorCount,
      totalAttempts: session.totalAttempts,
      durationSeconds: session.durationSeconds,
      accuracyPercentage: Number(session.accuracyPercentage),
    };
  }
}
