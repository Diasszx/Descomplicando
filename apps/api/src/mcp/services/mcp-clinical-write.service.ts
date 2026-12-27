import { Injectable } from '@nestjs/common';
import type {
  McpAtualizarPacienteInput,
  McpCadastrarPacienteInput,
  McpConfigurarMetaSemanalInput,
  McpPrescreverJogoInput,
  McpRemoverJogoDoPlanoInput,
  McpSalvarPlanoTerapeuticoInput,
} from '@fono/shared';
import { PrismaService } from '../../prisma/prisma.service';
import {
  calculateAgeYears,
  hasWriteScope,
  mcpErr,
  mcpOk,
  type McpConnectionContext,
  type McpToolExecutionResult,
} from '../mcp-context.interface';

const PATIENT_CREATE_MAX_PER_HOUR = 10;

@Injectable()
export class McpClinicalWriteService {
  constructor(private readonly prisma: PrismaService) {}

  private checkWriteAccess(ctx: McpConnectionContext): McpToolExecutionResult | null {
    if (ctx.role !== 'PROFISSIONAL' || !ctx.professionalId) {
      return mcpErr('ROLE_NOT_ALLOWED', 'Função exclusiva para profissionais.');
    }
    if (!hasWriteScope(ctx)) {
      return mcpErr(
        'WRITE_SCOPE_REQUIRED',
        'Esta conexão tem apenas permissão de Leitura. Reconecte a IA no FonoGames autorizando o nível "Escrita".',
      );
    }
    return null;
  }

  async cadastrarPaciente(
    ctx: McpConnectionContext,
    input: McpCadastrarPacienteInput,
  ): Promise<McpToolExecutionResult> {
    const denied = this.checkWriteAccess(ctx);
    if (denied) return denied;
    const professionalId = ctx.professionalId!;

    // FR-057: Limite de 10 cadastros por hora por conexão de IA
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentCount = await this.prisma.aiAuditLog.count({
      where: {
        aiConnectionId: ctx.connectionId,
        toolName: 'cadastrar_paciente',
        outcome: 'SUCCESS',
        createdAt: { gte: oneHourAgo },
      },
    });
    if (recentCount >= PATIENT_CREATE_MAX_PER_HOUR) {
      return mcpErr(
        'PATIENT_CREATE_RATE_LIMIT',
        'Limite de 10 cadastros de pacientes por hora atingido nesta conexão de IA. Tente novamente mais tarde.',
      );
    }

    const normalizedEmail = input.responsibleEmail.trim().toLowerCase();
    const existingEmail = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existingEmail) {
      return mcpErr(
        'EMAIL_ALREADY_REGISTERED',
        'Este endereço de e-mail já está em uso na plataforma.',
      );
    }

    if (input.gameIds && input.gameIds.length > 0) {
      const validGames = await this.prisma.game.count({
        where: { id: { in: input.gameIds }, isActive: true, deletedAt: null },
      });
      if (validGames !== input.gameIds.length) {
        return mcpErr('GAME_NOT_FOUND', 'Um ou mais jogos informados são inválidos ou inativos.');
      }
    }

    const birthDate = new Date(`${input.birthDate}T00:00:00.000Z`);

    // FR-050 / FR-070: cria em PENDING_CONFIRMATION, sem usuário Firebase e SEM enviar e-mail
    const patient = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          firebaseUid: null,
          name: input.name,
          email: normalizedEmail,
          emailVerified: false,
          role: 'PACIENTE',
          status: 'ACTIVE',
          mustChangePassword: false,
        },
      });

      const createdPatient = await tx.patient.create({
        data: {
          userId: user.id,
          professionalId,
          name: input.name,
          birthDate,
          ageGroup: input.ageGroup,
          activationStatus: 'PENDING_CONFIRMATION',
          creationSource: 'AI',
          createdByAiConnectionId: ctx.connectionId,
        },
      });

      if (input.gameIds && input.gameIds.length > 0) {
        const plan = await tx.therapeuticPlan.create({
          data: {
            patientId: createdPatient.id,
            professionalId,
            startDate: new Date(),
            status: 'ACTIVE',
          },
        });
        await tx.therapeuticPlanGame.createMany({
          data: input.gameIds.map((gameId) => ({
            planId: plan.id,
            gameId,
          })),
        });
      }

      if (input.weeklyGoal) {
        const enabled =
          input.weeklyGoal.daysOfWeek.length > 0 && Boolean(input.weeklyGoal.reminderTime);
        await tx.patientWeeklyGoal.create({
          data: {
            patientId: createdPatient.id,
            daysOfWeek: input.weeklyGoal.daysOfWeek,
            reminderTime: enabled ? input.weeklyGoal.reminderTime : null,
            timezone: 'America/Sao_Paulo',
            isEnabled: enabled,
          },
        });
      }

      return createdPatient;
    });

    return mcpOk({
      patientId: patient.id,
      name: patient.name,
      activationStatus: 'PENDING_CONFIRMATION',
      nextActionMessage:
        'Paciente cadastrado com sucesso em status "aguardando ativação". Nenhum e-mail foi enviado ainda: acesse o painel web do FonoGames para conferir o e-mail do responsável e confirmar o envio do convite.',
    });
  }

  async atualizarPaciente(
    ctx: McpConnectionContext,
    input: McpAtualizarPacienteInput,
  ): Promise<McpToolExecutionResult> {
    const denied = this.checkWriteAccess(ctx);
    if (denied) return denied;
    const professionalId = ctx.professionalId!;

    const existing = await this.prisma.patient.findFirst({
      where: { id: input.patientId, professionalId, deletedAt: null },
    });
    if (!existing) {
      return mcpErr('PATIENT_NOT_FOUND', 'Paciente não encontrado na sua carteira.');
    }

    const updated = await this.prisma.patient.update({
      where: { id: existing.id },
      data: {
        ...(input.name ? { name: input.name } : {}),
        ...(input.birthDate ? { birthDate: new Date(`${input.birthDate}T00:00:00.000Z`) } : {}),
        ...(input.ageGroup ? { ageGroup: input.ageGroup } : {}),
      },
    });

    if (input.name) {
      await this.prisma.user.update({
        where: { id: existing.userId },
        data: { name: input.name },
      });
    }

    return mcpOk({
      patientId: updated.id,
      name: updated.name,
      ageYears: calculateAgeYears(updated.birthDate),
      ageGroup: updated.ageGroup,
    });
  }

  async salvarPlanoTerapeutico(
    ctx: McpConnectionContext,
    input: McpSalvarPlanoTerapeuticoInput,
  ): Promise<McpToolExecutionResult> {
    const denied = this.checkWriteAccess(ctx);
    if (denied) return denied;
    const professionalId = ctx.professionalId!;

    const patient = await this.prisma.patient.findFirst({
      where: { id: input.patientId, professionalId, deletedAt: null },
    });
    if (!patient) {
      return mcpErr('PATIENT_NOT_FOUND', 'Paciente não encontrado na sua carteira.');
    }

    const existingPlan = await this.prisma.therapeuticPlan.findFirst({
      where: { patientId: patient.id, professionalId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    const startDate = input.startDate
      ? new Date(`${input.startDate}T00:00:00.000Z`)
      : existingPlan?.startDate ?? new Date();

    const plan = existingPlan
      ? await this.prisma.therapeuticPlan.update({
          where: { id: existingPlan.id },
          data: { status: input.status, startDate },
        })
      : await this.prisma.therapeuticPlan.create({
          data: {
            patientId: patient.id,
            professionalId,
            status: input.status,
            startDate,
          },
        });

    return mcpOk({
      planId: plan.id,
      patientId: patient.id,
      status: plan.status,
      startDate: plan.startDate.toISOString().slice(0, 10),
    });
  }

  async prescreverJogo(
    ctx: McpConnectionContext,
    input: McpPrescreverJogoInput,
  ): Promise<McpToolExecutionResult> {
    const denied = this.checkWriteAccess(ctx);
    if (denied) return denied;
    const professionalId = ctx.professionalId!;

    const [patient, game] = await Promise.all([
      this.prisma.patient.findFirst({
        where: { id: input.patientId, professionalId, deletedAt: null },
      }),
      this.prisma.game.findFirst({
        where: { id: input.gameId, isActive: true, deletedAt: null },
      }),
    ]);

    if (!patient) {
      return mcpErr('PATIENT_NOT_FOUND', 'Paciente não encontrado na sua carteira.');
    }
    if (!game) {
      return mcpErr('GAME_NOT_FOUND', 'Jogo não encontrado ou inativo.');
    }

    let plan = await this.prisma.therapeuticPlan.findFirst({
      where: { patientId: patient.id, professionalId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!plan) {
      plan = await this.prisma.therapeuticPlan.create({
        data: {
          patientId: patient.id,
          professionalId,
          startDate: new Date(),
          status: 'ACTIVE',
        },
      });
    }

    const release = await this.prisma.therapeuticPlanGame.upsert({
      where: { planId_gameId: { planId: plan.id, gameId: game.id } },
      update: {
        removedAt: null,
        removedByUserId: null,
        releasedLevelNumber: input.releasedLevelNumber ?? null,
        releasedAt: new Date(),
      },
      create: {
        planId: plan.id,
        gameId: game.id,
        releasedLevelNumber: input.releasedLevelNumber ?? null,
      },
    });

    return mcpOk({
      planId: plan.id,
      gameId: game.id,
      gameName: game.name,
      releasedLevelNumber: release.releasedLevelNumber,
      status: 'RELEASED',
    });
  }

  async removerJogoDoPlano(
    ctx: McpConnectionContext,
    input: McpRemoverJogoDoPlanoInput,
  ): Promise<McpToolExecutionResult> {
    const denied = this.checkWriteAccess(ctx);
    if (denied) return denied;
    const professionalId = ctx.professionalId!;

    const patient = await this.prisma.patient.findFirst({
      where: { id: input.patientId, professionalId, deletedAt: null },
    });
    if (!patient) {
      return mcpErr('PATIENT_NOT_FOUND', 'Paciente não encontrado na sua carteira.');
    }

    const plan = await this.prisma.therapeuticPlan.findFirst({
      where: { patientId: patient.id, professionalId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!plan) {
      return mcpErr('GAME_NOT_FOUND', 'Paciente não possui plano terapêutico ativo.');
    }

    const link = await this.prisma.therapeuticPlanGame.findUnique({
      where: { planId_gameId: { planId: plan.id, gameId: input.gameId } },
    });
    if (!link || link.removedAt !== null) {
      return mcpErr('GAME_NOT_FOUND', 'Jogo não está liberado no plano atual.');
    }

    const now = new Date();
    await this.prisma.therapeuticPlanGame.update({
      where: { planId_gameId: { planId: plan.id, gameId: input.gameId } },
      data: {
        removedAt: now,
        removedByUserId: ctx.userId,
      },
    });

    return mcpOk({
      planId: plan.id,
      gameId: input.gameId,
      removedAt: now.toISOString(),
      historyPreserved: true,
    });
  }

  async configurarMetaSemanal(
    ctx: McpConnectionContext,
    input: McpConfigurarMetaSemanalInput,
  ): Promise<McpToolExecutionResult> {
    const denied = this.checkWriteAccess(ctx);
    if (denied) return denied;
    const professionalId = ctx.professionalId!;

    const patient = await this.prisma.patient.findFirst({
      where: { id: input.patientId, professionalId, deletedAt: null },
    });
    if (!patient) {
      return mcpErr('PATIENT_NOT_FOUND', 'Paciente não encontrado na sua carteira.');
    }

    const uniqueDays = Array.from(new Set(input.daysOfWeek)).sort((a, b) => a - b);
    const enabled = input.isEnabled && uniqueDays.length > 0;

    const goal = await this.prisma.patientWeeklyGoal.upsert({
      where: { patientId: patient.id },
      update: {
        daysOfWeek: uniqueDays,
        reminderTime: input.reminderTime ?? null,
        timezone: input.timezone,
        isEnabled: enabled,
      },
      create: {
        patientId: patient.id,
        daysOfWeek: uniqueDays,
        reminderTime: input.reminderTime ?? null,
        timezone: input.timezone,
        isEnabled: enabled,
      },
    });

    return mcpOk({
      patientId: patient.id,
      daysOfWeek: goal.daysOfWeek,
      targetPerWeek: goal.isEnabled ? goal.daysOfWeek.length : 0,
      reminderTime: goal.reminderTime,
      isEnabled: goal.isEnabled,
    });
  }
}
