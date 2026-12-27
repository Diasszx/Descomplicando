import { Injectable } from '@nestjs/common';
import type {
  McpAdesaoMetaSemanalInput,
  McpBuscarPacientesInput,
  McpComparativoCarteiraInput,
  McpDetalharJogoInput,
  McpHistoricoSessoesPacienteInput,
  McpListarJogosInput,
  McpMetricasDesempenhoPacienteInput,
  McpResumoEvolucaoPacienteInput,
} from '@fono/shared';
import { PrismaService } from '../../prisma/prisma.service';
import {
  calculateAgeYears,
  mcpErr,
  mcpOk,
  type McpConnectionContext,
  type McpToolExecutionResult,
} from '../mcp-context.interface';

function parseIsoStart(dateStr?: string): Date | undefined {
  return dateStr ? new Date(`${dateStr}T00:00:00.000Z`) : undefined;
}

function parseIsoEnd(dateStr?: string): Date | undefined {
  return dateStr ? new Date(`${dateStr}T23:59:59.999Z`) : undefined;
}

function buildDateRangeFilter(fromDate?: string, toDate?: string): { gte?: Date; lte?: Date } | undefined {
  if (!fromDate && !toDate) return undefined;
  const filter: { gte?: Date; lte?: Date } = {};
  const gte = parseIsoStart(fromDate);
  const lte = parseIsoEnd(toDate);
  if (gte) filter.gte = gte;
  if (lte) filter.lte = lte;
  return filter;
}

function getIsoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

@Injectable()
export class McpClinicalReadService {
  constructor(private readonly prisma: PrismaService) {}

  // --- Grupo 1: Catálogo (todos os perfis) ---
  async listarJogos(
    ctx: McpConnectionContext,
    input: McpListarJogosInput,
  ): Promise<McpToolExecutionResult> {
    let allowedGameIds: string[] | undefined;
    if (ctx.role === 'PACIENTE') {
      if (!ctx.patientId) {
        return mcpOk({ items: [], total: 0 });
      }
      const planGames = await this.prisma.therapeuticPlanGame.findMany({
        where: {
          removedAt: null,
          plan: {
            patientId: ctx.patientId,
            status: 'ACTIVE',
            deletedAt: null,
          },
        },
        select: { gameId: true },
      });
      allowedGameIds = planGames.map((pg) => pg.gameId);
      if (allowedGameIds.length === 0) {
        return mcpOk({ items: [], total: 0 });
      }
    }

    const where = {
      isActive: true,
      deletedAt: null,
      ...(allowedGameIds ? { id: { in: allowedGameIds } } : {}),
      ...(input.mechanicType ? { mechanicType: input.mechanicType } : {}),
      ...(input.areaId || input.skillId
        ? {
            exercises: {
              some: {
                exercise: {
                  objective: {
                    skill: {
                      ...(input.skillId ? { id: input.skillId } : {}),
                      ...(input.areaId ? { areaId: input.areaId } : {}),
                    },
                  },
                },
              },
            },
          }
        : {}),
    };

    const [total, games] = await Promise.all([
      this.prisma.game.count({ where }),
      this.prisma.game.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        include: {
          levels: { where: { isActive: true }, select: { id: true } },
          exercises: {
            include: {
              exercise: {
                include: {
                  objective: {
                    include: {
                      skill: { include: { area: true } },
                    },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

    return mcpOk({
      items: games.map((g) => {
        const areas = Array.from(
          new Set(g.exercises.map((e) => e.exercise.objective.skill.area.name)),
        );
        const skills = Array.from(
          new Set(g.exercises.map((e) => e.exercise.objective.skill.name)),
        );
        return {
          id: g.id,
          slug: g.slug,
          name: g.name,
          categoryLabel: g.categoryLabel,
          mechanicType: g.mechanicType,
          levelsCount: g.levels.length,
          areas,
          skills,
        };
      }),
      total,
    });
  }

  async detalharJogo(
    ctx: McpConnectionContext,
    input: McpDetalharJogoInput,
  ): Promise<McpToolExecutionResult> {
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        input.slugOrId,
      );
    const game = await this.prisma.game.findFirst({
      where: {
        isActive: true,
        deletedAt: null,
        ...(isUuid ? { id: input.slugOrId } : { slug: input.slugOrId }),
      },
      include: {
        levels: {
          where: { isActive: true },
          orderBy: { levelNumber: 'asc' },
          select: { levelNumber: true, title: true, difficultyLabel: true },
        },
        exercises: {
          include: {
            exercise: {
              include: {
                objective: {
                  include: { skill: { include: { area: true } } },
                },
              },
            },
          },
        },
      },
    });

    if (!game) {
      return mcpErr('GAME_NOT_FOUND', 'Jogo não encontrado ou inativo.');
    }

    if (ctx.role === 'PACIENTE') {
      const released = ctx.patientId
        ? await this.prisma.therapeuticPlanGame.findFirst({
            where: {
              gameId: game.id,
              removedAt: null,
              plan: { patientId: ctx.patientId, status: 'ACTIVE', deletedAt: null },
            },
          })
        : null;
      if (!released) {
        return mcpErr('GAME_NOT_FOUND', 'Jogo não liberado no seu plano terapêutico.');
      }
    }

    return mcpOk({
      id: game.id,
      slug: game.slug,
      name: game.name,
      description: game.description,
      categoryLabel: game.categoryLabel,
      mechanicType: game.mechanicType,
      areas: Array.from(
        new Set(game.exercises.map((e) => e.exercise.objective.skill.area.name)),
      ),
      skills: Array.from(
        new Set(game.exercises.map((e) => e.exercise.objective.skill.name)),
      ),
      objectives: Array.from(
        new Set(game.exercises.map((e) => e.exercise.objective.description)),
      ),
      levels: game.levels.map((lvl) => ({
        number: lvl.levelNumber,
        title: lvl.title,
        difficulty: lvl.difficultyLabel,
      })),
    });
  }

  async listarAreasTerapeuticas(): Promise<McpToolExecutionResult> {
    const areas = await this.prisma.therapeuticArea.findMany({
      orderBy: { name: 'asc' },
      include: {
        skills: {
          orderBy: { name: 'asc' },
          include: {
            objectives: {
              orderBy: { description: 'asc' },
              select: { id: true, description: true },
            },
          },
        },
      },
    });

    return mcpOk({
      areas: areas.map((area) => ({
        id: area.id,
        name: area.name,
        skills: area.skills.map((skill) => ({
          id: skill.id,
          name: skill.name,
          objectives: skill.objectives,
        })),
      })),
    });
  }

  // --- Grupo 2: Profissional Leitura ---
  private requireProfessionalId(ctx: McpConnectionContext): string | null {
    if (ctx.role !== 'PROFISSIONAL' || !ctx.professionalId) {
      return null;
    }
    return ctx.professionalId;
  }

  private async findOwnedPatient(professionalId: string, patientId: string) {
    return this.prisma.patient.findFirst({
      where: {
        id: patientId,
        professionalId,
        deletedAt: null,
      },
    });
  }

  async buscarPacientes(
    ctx: McpConnectionContext,
    input: McpBuscarPacientesInput,
  ): Promise<McpToolExecutionResult> {
    const professionalId = this.requireProfessionalId(ctx);
    if (!professionalId) {
      return mcpErr('ROLE_NOT_ALLOWED', 'Função exclusiva para profissionais.');
    }

    const where = {
      professionalId,
      deletedAt: null,
      ...(input.activationStatus ? { activationStatus: input.activationStatus } : {}),
      ...(input.query
        ? { name: { contains: input.query, mode: 'insensitive' as const } }
        : {}),
    };

    const [total, patients] = await Promise.all([
      this.prisma.patient.count({ where }),
      this.prisma.patient.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        include: {
          therapeuticPlans: {
            where: { deletedAt: null },
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: { status: true },
          },
          weeklyGoal: { select: { isEnabled: true } },
        },
      }),
    ]);

    return mcpOk({
      items: patients.map((p) => ({
        id: p.id,
        name: p.name,
        ageYears: calculateAgeYears(p.birthDate),
        ageGroup: p.ageGroup,
        activationStatus: p.activationStatus,
        activePlanStatus: p.therapeuticPlans[0]?.status ?? null,
        weeklyGoalEnabled: p.weeklyGoal?.isEnabled ?? false,
      })),
      total,
    });
  }

  async fichaPaciente(
    ctx: McpConnectionContext,
    patientId: string,
  ): Promise<McpToolExecutionResult> {
    const professionalId = this.requireProfessionalId(ctx);
    if (!professionalId) {
      return mcpErr('ROLE_NOT_ALLOWED', 'Função exclusiva para profissionais.');
    }

    const patient = await this.prisma.patient.findFirst({
      where: { id: patientId, professionalId, deletedAt: null },
      include: {
        therapeuticPlans: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            releasedGames: { where: { removedAt: null }, select: { gameId: true } },
          },
        },
        gameSessions: {
          where: { deletedAt: null },
          orderBy: { startedAt: 'desc' },
          take: 1,
          select: { startedAt: true },
        },
      },
    });

    if (!patient) {
      return mcpErr('PATIENT_NOT_FOUND', 'Paciente não encontrado na sua carteira.');
    }

    const plan = patient.therapeuticPlans[0] ?? null;
    return mcpOk({
      id: patient.id,
      name: patient.name,
      ageYears: calculateAgeYears(patient.birthDate),
      ageGroup: patient.ageGroup,
      startedAt: patient.createdAt.toISOString(),
      activationStatus: patient.activationStatus,
      activePlanStatus: plan?.status ?? null,
      releasedGamesCount: plan?.releasedGames.length ?? 0,
      lastSessionAt: patient.gameSessions[0]?.startedAt.toISOString() ?? null,
    });
  }

  async planoTerapeuticoPaciente(
    ctx: McpConnectionContext,
    patientId: string,
  ): Promise<McpToolExecutionResult> {
    const professionalId = this.requireProfessionalId(ctx);
    if (!professionalId) {
      return mcpErr('ROLE_NOT_ALLOWED', 'Função exclusiva para profissionais.');
    }

    const patient = await this.findOwnedPatient(professionalId, patientId);
    if (!patient) {
      return mcpErr('PATIENT_NOT_FOUND', 'Paciente não encontrado na sua carteira.');
    }

    const plan = await this.prisma.therapeuticPlan.findFirst({
      where: { patientId: patient.id, professionalId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: {
        releasedGames: {
          where: { removedAt: null },
          include: {
            game: {
              include: {
                exercises: {
                  include: { exercise: { include: { objective: true } } },
                },
              },
            },
          },
        },
      },
    });

    if (!plan) {
      return mcpOk({ plan: null, message: 'Nenhum plano terapêutico cadastrado.' });
    }

    const objectives = Array.from(
      new Set(
        plan.releasedGames.flatMap((rg) =>
          rg.game.exercises.map((ex) => ex.exercise.objective.description),
        ),
      ),
    );

    return mcpOk({
      planId: plan.id,
      status: plan.status,
      startDate: plan.startDate.toISOString().slice(0, 10),
      objectives,
      releasedGames: plan.releasedGames.map((rg) => ({
        gameId: rg.gameId,
        slug: rg.game.slug,
        name: rg.game.name,
        releasedLevelNumber: rg.releasedLevelNumber,
        releasedAt: rg.releasedAt.toISOString(),
      })),
    });
  }

  async historicoSessoesPaciente(
    ctx: McpConnectionContext,
    input: McpHistoricoSessoesPacienteInput,
  ): Promise<McpToolExecutionResult> {
    const professionalId = this.requireProfessionalId(ctx);
    if (!professionalId) {
      return mcpErr('ROLE_NOT_ALLOWED', 'Função exclusiva para profissionais.');
    }

    const patient = await this.findOwnedPatient(professionalId, input.patientId);
    if (!patient) {
      return mcpErr('PATIENT_NOT_FOUND', 'Paciente não encontrado na sua carteira.');
    }

    const startedAtFilter = buildDateRangeFilter(input.fromDate, input.toDate);
    const where = {
      patientId: patient.id,
      deletedAt: null,
      ...(input.gameId ? { gameId: input.gameId } : {}),
      ...(input.origin ? { origin: input.origin } : {}),
      ...(startedAtFilter ? { startedAt: startedAtFilter } : {}),
    };

    const [total, sessions] = await Promise.all([
      this.prisma.gameSession.count({ where }),
      this.prisma.gameSession.findMany({
        where,
        orderBy: { startedAt: 'desc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        include: {
          game: { select: { name: true } },
          level: { select: { levelNumber: true } },
        },
      }),
    ]);

    return mcpOk({
      items: sessions.map((s) => ({
        sessionId: s.id,
        gameName: s.game.name,
        levelNumber: s.level.levelNumber,
        origin: s.origin,
        status: s.status,
        startedAt: s.startedAt.toISOString(),
        durationSeconds: s.durationSeconds,
        correctCount: s.correctCount,
        errorCount: s.errorCount,
        accuracyPercentage: Number(s.accuracyPercentage),
      })),
      total,
    });
  }

  async metricasDesempenhoPaciente(
    ctx: McpConnectionContext,
    input: McpMetricasDesempenhoPacienteInput,
  ): Promise<McpToolExecutionResult> {
    const professionalId = this.requireProfessionalId(ctx);
    if (!professionalId) {
      return mcpErr('ROLE_NOT_ALLOWED', 'Função exclusiva para profissionais.');
    }

    const patient = await this.findOwnedPatient(professionalId, input.patientId);
    if (!patient) {
      return mcpErr('PATIENT_NOT_FOUND', 'Paciente não encontrado na sua carteira.');
    }

    const startedAtFilter = buildDateRangeFilter(input.fromDate, input.toDate);
    const sessions = await this.prisma.gameSession.findMany({
      where: {
        patientId: patient.id,
        deletedAt: null,
        ...(input.gameId ? { gameId: input.gameId } : {}),
        ...(startedAtFilter ? { startedAt: startedAtFilter } : {}),
      },
      orderBy: { startedAt: 'asc' },
      include: {
        game: { select: { id: true, name: true } },
        attempts: { select: { reactionTimeMs: true } },
      },
    });

    const totalSessions = sessions.length;
    const completed = sessions.filter((s) => s.status === 'COMPLETED');
    const avgAccuracyPercentage =
      completed.length > 0
        ? Number(
            (
              completed.reduce((acc, s) => acc + Number(s.accuracyPercentage), 0) /
              completed.length
            ).toFixed(2),
          )
        : 0;
    const allReactions = sessions.flatMap((s) => s.attempts.map((a) => a.reactionTimeMs));
    const avgReactionTimeMs =
      allReactions.length > 0
        ? Math.round(allReactions.reduce((a, b) => a + b, 0) / allReactions.length)
        : 0;

    const byGameMap = new Map<
      string,
      { gameName: string; accuracies: number[]; reactions: number[]; total: number }
    >();
    for (const s of sessions) {
      const entry = byGameMap.get(s.game.id) ?? {
        gameName: s.game.name,
        accuracies: [],
        reactions: [],
        total: 0,
      };
      entry.total += 1;
      if (s.status === 'COMPLETED') {
        entry.accuracies.push(Number(s.accuracyPercentage));
      }
      for (const a of s.attempts) {
        entry.reactions.push(a.reactionTimeMs);
      }
      byGameMap.set(s.game.id, entry);
    }

    const byGame = Array.from(byGameMap.entries()).map(([gameId, stats]) => {
      const avgAcc =
        stats.accuracies.length > 0
          ? Number(
              (
                stats.accuracies.reduce((a, b) => a + b, 0) / stats.accuracies.length
              ).toFixed(2),
            )
          : 0;
      const avgReact =
        stats.reactions.length > 0
          ? Math.round(stats.reactions.reduce((a, b) => a + b, 0) / stats.reactions.length)
          : 0;
      let trend: 'IMPROVING' | 'STABLE' | 'DECLINING' = 'STABLE';
      const firstAcc = stats.accuracies[0];
      const lastAcc = stats.accuracies[stats.accuracies.length - 1];
      if (firstAcc !== undefined && lastAcc !== undefined && stats.accuracies.length >= 2) {
        const delta = lastAcc - firstAcc;
        if (delta >= 5) trend = 'IMPROVING';
        else if (delta <= -5) trend = 'DECLINING';
      }
      return {
        gameId,
        gameName: stats.gameName,
        sessions: stats.total,
        avgAccuracyPercentage: avgAcc,
        avgReactionTimeMs: avgReact,
        trend,
      };
    });

    return mcpOk({
      totalSessions,
      completedSessions: completed.length,
      avgAccuracyPercentage,
      avgReactionTimeMs,
      byGame,
    });
  }

  async adesaoMetaSemanal(
    ctx: McpConnectionContext,
    input: McpAdesaoMetaSemanalInput,
  ): Promise<McpToolExecutionResult> {
    const professionalId = this.requireProfessionalId(ctx);
    if (!professionalId) {
      return mcpErr('ROLE_NOT_ALLOWED', 'Função exclusiva para profissionais.');
    }

    const patients = await this.prisma.patient.findMany({
      where: {
        professionalId,
        deletedAt: null,
        ...(input.patientId ? { id: input.patientId } : {}),
      },
      include: { weeklyGoal: true },
    });

    if (input.patientId && patients.length === 0) {
      return mcpErr('PATIENT_NOT_FOUND', 'Paciente não encontrado na sua carteira.');
    }

    const since = new Date(Date.now() - input.weeks * 7 * 24 * 60 * 60 * 1000);
    const sessions = await this.prisma.gameSession.findMany({
      where: {
        patientId: { in: patients.map((p) => p.id) },
        status: 'COMPLETED',
        deletedAt: null,
        startedAt: { gte: since },
      },
      select: { patientId: true, startedAt: true },
    });

    const weekKeys: string[] = [];
    for (let i = input.weeks - 1; i >= 0; i -= 1) {
      weekKeys.push(getIsoWeekKey(new Date(Date.now() - i * 7 * 24 * 60 * 60 * 1000)));
    }
    const uniqueWeekKeys = Array.from(new Set(weekKeys));

    const items = patients.map((p) => {
      const targetDays = p.weeklyGoal?.isEnabled ? p.weeklyGoal.daysOfWeek.length : 0;
      const patientSessions = sessions.filter((s) => s.patientId === p.id);
      const weeks = uniqueWeekKeys.map((weekKey) => {
        const days = new Set(
          patientSessions
            .filter((s) => getIsoWeekKey(s.startedAt) === weekKey)
            .map((s) => s.startedAt.toISOString().slice(0, 10)),
        );
        return {
          weekKey,
          completedDays: days.size,
          targetDays,
          achieved: targetDays > 0 ? days.size >= targetDays : false,
        };
      });
      return {
        patientId: p.id,
        patientName: p.name,
        targetPerWeek: targetDays,
        isEnabled: p.weeklyGoal?.isEnabled ?? false,
        weeks,
      };
    });

    return mcpOk({ items });
  }

  // --- Grupo 3: Relatórios ---
  async resumoEvolucaoPaciente(
    ctx: McpConnectionContext,
    input: McpResumoEvolucaoPacienteInput,
  ): Promise<McpToolExecutionResult> {
    const professionalId = this.requireProfessionalId(ctx);
    if (!professionalId) {
      return mcpErr('ROLE_NOT_ALLOWED', 'Função exclusiva para profissionais.');
    }

    const patient = await this.prisma.patient.findFirst({
      where: { id: input.patientId, professionalId, deletedAt: null },
      include: { weeklyGoal: true },
    });
    if (!patient) {
      return mcpErr('PATIENT_NOT_FOUND', 'Paciente não encontrado na sua carteira.');
    }

    const periodFilter = buildDateRangeFilter(input.fromDate, input.toDate);
    const sessions = await this.prisma.gameSession.findMany({
      where: {
        patientId: patient.id,
        deletedAt: null,
        ...(periodFilter ? { startedAt: periodFilter } : {}),
      },
      orderBy: { startedAt: 'asc' },
      include: { attempts: { select: { reactionTimeMs: true } } },
    });

    const completed = sessions.filter((s) => s.status === 'COMPLETED');
    const firstCompleted = completed[0];
    const lastCompleted = completed[completed.length - 1];
    const accuracyStartPct = firstCompleted ? Number(firstCompleted.accuracyPercentage) : 0;
    const accuracyEndPct = lastCompleted ? Number(lastCompleted.accuracyPercentage) : 0;
    const accuracyDeltaPct = Number((accuracyEndPct - accuracyStartPct).toFixed(2));
    const reactions = sessions.flatMap((s) => s.attempts.map((a) => a.reactionTimeMs));
    const avgReactionTimeMs =
      reactions.length > 0
        ? Math.round(reactions.reduce((a, b) => a + b, 0) / reactions.length)
        : 0;

    const targetPerWeek = patient.weeklyGoal?.isEnabled
      ? patient.weeklyGoal.daysOfWeek.length
      : 0;
    const totalDays = Math.max(
      1,
      Math.ceil(
        (Date.parse(`${input.toDate}T23:59:59.999Z`) -
          Date.parse(`${input.fromDate}T00:00:00.000Z`)) /
          (1000 * 60 * 60 * 24),
      ),
    );
    const expectedPracticeDays =
      targetPerWeek > 0 ? Math.max(1, Math.round((totalDays / 7) * targetPerWeek)) : 0;
    const distinctPracticeDays = new Set(
      completed.map((s) => s.startedAt.toISOString().slice(0, 10)),
    ).size;
    const weeklyGoalAdherencePct =
      expectedPracticeDays > 0
        ? Math.min(100, Math.round((distinctPracticeDays / expectedPracticeDays) * 100))
        : 0;

    const highlights: string[] = [];
    const attentionPoints: string[] = [];
    if (accuracyDeltaPct >= 5) {
      highlights.push(`Evolução positiva de +${accuracyDeltaPct}% na taxa de acerto.`);
    }
    if (weeklyGoalAdherencePct >= 80) {
      highlights.push(`Boa adesão à meta semanal (${weeklyGoalAdherencePct}%).`);
    }
    if (completed.length === 0) {
      attentionPoints.push('Nenhuma sessão concluída no período selecionado.');
    }
    if (accuracyDeltaPct <= -5) {
      attentionPoints.push(`Queda de ${Math.abs(accuracyDeltaPct)}% na taxa de acerto.`);
    }
    if (targetPerWeek > 0 && weeklyGoalAdherencePct < 50) {
      attentionPoints.push(`Baixa adesão à meta semanal (${weeklyGoalAdherencePct}%).`);
    }

    return mcpOk({
      patientId: patient.id,
      patientName: patient.name,
      period: { fromDate: input.fromDate, toDate: input.toDate },
      sessionsCount: sessions.length,
      accuracyStartPct,
      accuracyEndPct,
      accuracyDeltaPct,
      avgReactionTimeMs,
      weeklyGoalAdherencePct,
      highlights,
      attentionPoints,
    });
  }

  async comparativoCarteira(
    ctx: McpConnectionContext,
    input: McpComparativoCarteiraInput,
  ): Promise<McpToolExecutionResult> {
    const professionalId = this.requireProfessionalId(ctx);
    if (!professionalId) {
      return mcpErr('ROLE_NOT_ALLOWED', 'Função exclusiva para profissionais.');
    }

    const patients = await this.prisma.patient.findMany({
      where: { professionalId, deletedAt: null },
      include: { weeklyGoal: true },
    });

    const periodFilter = buildDateRangeFilter(input.fromDate, input.toDate);
    const sessions = await this.prisma.gameSession.findMany({
      where: {
        patientId: { in: patients.map((p) => p.id) },
        deletedAt: null,
        ...(periodFilter ? { startedAt: periodFilter } : {}),
      },
      select: {
        patientId: true,
        status: true,
        startedAt: true,
        accuracyPercentage: true,
      },
    });

    const totalDays = Math.max(
      1,
      Math.ceil(
        (Date.parse(`${input.toDate}T23:59:59.999Z`) -
          Date.parse(`${input.fromDate}T00:00:00.000Z`)) /
          (1000 * 60 * 60 * 24),
      ),
    );

    const rows = patients.map((p) => {
      const ps = sessions.filter((s) => s.patientId === p.id);
      const completed = ps.filter((s) => s.status === 'COMPLETED');
      const avgAccuracyPct =
        completed.length > 0
          ? Number(
              (
                completed.reduce((acc, s) => acc + Number(s.accuracyPercentage), 0) /
                completed.length
              ).toFixed(2),
            )
          : 0;
      const targetPerWeek = p.weeklyGoal?.isEnabled ? p.weeklyGoal.daysOfWeek.length : 0;
      const expected =
        targetPerWeek > 0 ? Math.max(1, Math.round((totalDays / 7) * targetPerWeek)) : 0;
      const distinctDays = new Set(
        completed.map((s) => s.startedAt.toISOString().slice(0, 10)),
      ).size;
      const adherencePct =
        expected > 0 ? Math.min(100, Math.round((distinctDays / expected) * 100)) : 0;

      return {
        patientId: p.id,
        patientName: p.name,
        sessionsCount: ps.length,
        avgAccuracyPct,
        adherencePct,
      };
    });

    rows.sort((a, b) => {
      if (input.sortBy === 'accuracy') return b.avgAccuracyPct - a.avgAccuracyPct;
      if (input.sortBy === 'sessions') return b.sessionsCount - a.sessionsCount;
      return b.adherencePct - a.adherencePct;
    });

    const avgAdherencePct =
      rows.length > 0
        ? Math.round(rows.reduce((acc, r) => acc + r.adherencePct, 0) / rows.length)
        : 0;
    const avgAccuracyPct =
      rows.length > 0
        ? Number(
            (rows.reduce((acc, r) => acc + r.avgAccuracyPct, 0) / rows.length).toFixed(2),
          )
        : 0;

    return mcpOk({
      period: { fromDate: input.fromDate, toDate: input.toDate },
      totalPatients: rows.length,
      avgAdherencePct,
      avgAccuracyPct,
      patients: rows,
    });
  }
}
