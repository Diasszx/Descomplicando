import { Injectable } from '@nestjs/common';
import type {
  McpAjustarLembretesInput,
  McpMeuHistoricoInput,
  McpMeuProgressoInput,
} from '@fono/shared';
import { PrismaService } from '../../prisma/prisma.service';
import {
  hasWriteScope,
  mcpErr,
  mcpOk,
  type McpConnectionContext,
  type McpToolExecutionResult,
} from '../mcp-context.interface';

@Injectable()
export class McpSelfService {
  constructor(private readonly prisma: PrismaService) {}

  private isSelfProfile(ctx: McpConnectionContext): boolean {
    return ctx.role === 'PACIENTE' || ctx.role === 'AUTONOMO';
  }

  async meuHistorico(
    ctx: McpConnectionContext,
    input: McpMeuHistoricoInput,
  ): Promise<McpToolExecutionResult> {
    if (!this.isSelfProfile(ctx)) {
      return mcpErr('ROLE_NOT_ALLOWED', 'Função disponível apenas para paciente ou usuário autônomo.');
    }

    const where = {
      deletedAt: null,
      ...(ctx.role === 'PACIENTE' && ctx.patientId
        ? { patientId: ctx.patientId }
        : { executedByUserId: ctx.userId }),
      ...(input.gameId ? { gameId: input.gameId } : {}),
      ...(input.fromDate || input.toDate
        ? {
            startedAt: {
              ...(input.fromDate ? { gte: new Date(`${input.fromDate}T00:00:00.000Z`) } : {}),
              ...(input.toDate ? { lte: new Date(`${input.toDate}T23:59:59.999Z`) } : {}),
            },
          }
        : {}),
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

  async meuProgresso(
    ctx: McpConnectionContext,
    input: McpMeuProgressoInput,
  ): Promise<McpToolExecutionResult> {
    if (!this.isSelfProfile(ctx)) {
      return mcpErr('ROLE_NOT_ALLOWED', 'Função disponível apenas para paciente ou usuário autônomo.');
    }

    const where = {
      deletedAt: null,
      ...(ctx.role === 'PACIENTE' && ctx.patientId
        ? { patientId: ctx.patientId }
        : { executedByUserId: ctx.userId }),
      ...(input.fromDate || input.toDate
        ? {
            startedAt: {
              ...(input.fromDate ? { gte: new Date(`${input.fromDate}T00:00:00.000Z`) } : {}),
              ...(input.toDate ? { lte: new Date(`${input.toDate}T23:59:59.999Z`) } : {}),
            },
          }
        : {}),
    };

    const [sessions, goal] = await Promise.all([
      this.prisma.gameSession.findMany({
        where,
        select: { status: true, accuracyPercentage: true, startedAt: true },
      }),
      ctx.role === 'PACIENTE' && ctx.patientId
        ? this.prisma.patientWeeklyGoal.findUnique({ where: { patientId: ctx.patientId } })
        : Promise.resolve(null),
    ]);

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

    // Dias concluídos na semana atual (segunda a domingo UTC)
    const now = new Date();
    const day = now.getUTCDay() || 7;
    const monday = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (day - 1)),
    );
    const completedDaysThisWeek = new Set(
      completed
        .filter((s) => s.startedAt.getTime() >= monday.getTime())
        .map((s) => s.startedAt.toISOString().slice(0, 10)),
    ).size;

    const targetDays = goal?.isEnabled ? goal.daysOfWeek.length : 0;

    return mcpOk({
      totalSessions: sessions.length,
      completedSessions: completed.length,
      avgAccuracyPercentage,
      weeklyGoal: {
        isEnabled: goal?.isEnabled ?? false,
        targetDays,
        completedDays: completedDaysThisWeek,
        remainingDays: Math.max(0, targetDays - completedDaysThisWeek),
        daysOfWeek: goal?.daysOfWeek ?? [],
        reminderTime: goal?.reminderTime ?? null,
      },
    });
  }

  async ajustarLembretes(
    ctx: McpConnectionContext,
    input: McpAjustarLembretesInput,
  ): Promise<McpToolExecutionResult> {
    if (!this.isSelfProfile(ctx)) {
      return mcpErr('ROLE_NOT_ALLOWED', 'Função disponível apenas para paciente ou usuário autônomo.');
    }
    if (!hasWriteScope(ctx)) {
      return mcpErr(
        'WRITE_SCOPE_REQUIRED',
        'Esta conexão tem apenas permissão de Leitura. Reconecte a IA autorizando o nível "Escrita".',
      );
    }

    if (ctx.role === 'PACIENTE') {
      if (!ctx.patientId) {
        return mcpErr('PATIENT_NOT_FOUND', 'Perfil de paciente não encontrado.');
      }
      const existing = await this.prisma.patientWeeklyGoal.findUnique({
        where: { patientId: ctx.patientId },
      });
      if (!existing) {
        return mcpOk({
          notificationsEnabled: input.notificationsEnabled,
          reminderTime: null,
          daysOfWeek: [],
          note: 'Nenhuma meta semanal definida pelo profissional ainda.',
        });
      }
      // Paciente altera apenas preferência de notificações (nunca dias/horário prescritos)
      const updated = await this.prisma.patientWeeklyGoal.update({
        where: { patientId: ctx.patientId },
        data: { patientNotificationsEnabled: input.notificationsEnabled },
      });
      return mcpOk({
        notificationsEnabled: updated.patientNotificationsEnabled,
        reminderTime: updated.reminderTime,
        daysOfWeek: updated.daysOfWeek,
      });
    }

    // AUTONOMO (sem paciente vinculado): retorna confirmação das preferências
    return mcpOk({
      notificationsEnabled: input.notificationsEnabled,
      reminderTime: input.reminderTime ?? null,
      daysOfWeek: input.daysOfWeek ?? [],
    });
  }
}
