import { ForbiddenException, Injectable } from '@nestjs/common';
import {
  DEFAULT_WEEKLY_GOAL_TIMEZONE,
  type RegisterNotificationDeviceRequest,
  type RegisterNotificationDeviceResponse,
  type UnregisterNotificationDeviceRequest,
  type UpdateNotificationPreferencesRequest,
  type WeeklyGoalProgress,
} from '@fono/shared';
import { PrismaService } from '../prisma/prisma.service';
import { StructuredLoggerService } from '../common/logger/structured-logger.service';
import type { CurrentAuthUser } from '../auth/decorators/current-user.decorator';
import {
  WeeklyGoalProgressService,
  getLocalDateTimeInfo,
} from './weekly-goal-progress.service';
import { buildWeeklyGoalCompletedMessage } from './notification-message.builder';
import { FcmPushService } from './fcm-push.service';

function isPrismaUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'P2002'
  );
}

@Injectable()
export class NotificationsService {
  private readonly logger = new StructuredLoggerService();

  constructor(
    private readonly prisma: PrismaService,
    private readonly progressService: WeeklyGoalProgressService,
    private readonly fcmPushService: FcmPushService,
  ) {}

  async registerDevice(
    actor: CurrentAuthUser,
    input: RegisterNotificationDeviceRequest,
  ): Promise<RegisterNotificationDeviceResponse> {
    const now = new Date();
    await this.prisma.notificationDeviceToken.upsert({
      where: { token: input.token },
      update: {
        userId: actor.id,
        platform: input.platform,
        deviceLabel: input.deviceLabel ?? null,
        isActive: true,
        lastSeenAt: now,
        revokedAt: null,
      },
      create: {
        userId: actor.id,
        token: input.token,
        platform: input.platform,
        deviceLabel: input.deviceLabel ?? null,
        isActive: true,
        lastSeenAt: now,
      },
    });

    this.logger.log(
      {
        event: 'notification_device_registered',
        userId: actor.id,
        platform: input.platform,
      },
      'NotificationsService',
    );

    return {
      registered: true,
      platform: input.platform,
    };
  }

  async unregisterDevice(
    actor: CurrentAuthUser,
    input: UnregisterNotificationDeviceRequest,
  ): Promise<void> {
    await this.prisma.notificationDeviceToken.updateMany({
      where: {
        userId: actor.id,
        token: input.token,
        isActive: true,
      },
      data: {
        isActive: false,
        revokedAt: new Date(),
      },
    });

    this.logger.log(
      {
        event: 'notification_device_unregistered',
        userId: actor.id,
      },
      'NotificationsService',
    );
  }

  async getMyWeeklyGoalProgress(actor: CurrentAuthUser): Promise<WeeklyGoalProgress> {
    if (actor.role !== 'PACIENTE') {
      throw new ForbiddenException('Apenas pacientes podem consultar a meta semanal.');
    }

    const patient = await this.prisma.patient.findFirst({
      where: { userId: actor.id, deletedAt: null },
      select: {
        id: true,
        weeklyGoal: {
          select: {
            daysOfWeek: true,
            reminderTime: true,
            timezone: true,
            isEnabled: true,
            patientNotificationsEnabled: true,
          },
        },
      },
    });

    if (!patient) {
      throw new ForbiddenException('Perfil de paciente não encontrado.');
    }

    return this.progressService.getProgressForPatient(patient.id, patient.weeklyGoal);
  }

  async updateMyNotificationPreferences(
    actor: CurrentAuthUser,
    input: UpdateNotificationPreferencesRequest,
  ): Promise<WeeklyGoalProgress> {
    if (actor.role !== 'PACIENTE') {
      throw new ForbiddenException('Apenas pacientes podem alterar preferências de notificação.');
    }

    const patient = await this.prisma.patient.findFirst({
      where: { userId: actor.id, deletedAt: null },
      select: { id: true },
    });

    if (!patient) {
      throw new ForbiddenException('Perfil de paciente não encontrado.');
    }

    const updatedGoal = await this.prisma.patientWeeklyGoal.upsert({
      where: { patientId: patient.id },
      update: {
        patientNotificationsEnabled: input.patientNotificationsEnabled,
      },
      create: {
        patientId: patient.id,
        daysOfWeek: [],
        reminderTime: null,
        timezone: DEFAULT_WEEKLY_GOAL_TIMEZONE,
        isEnabled: false,
        patientNotificationsEnabled: input.patientNotificationsEnabled,
      },
      select: {
        daysOfWeek: true,
        reminderTime: true,
        timezone: true,
        isEnabled: true,
        patientNotificationsEnabled: true,
      },
    });

    this.logger.log(
      {
        event: 'patient_notification_preferences_updated',
        patientId: patient.id,
        patientNotificationsEnabled: input.patientNotificationsEnabled,
      },
      'NotificationsService',
    );

    return this.progressService.getProgressForPatient(patient.id, updatedGoal);
  }

  async notifyWeeklyGoalCompletedIfNeeded(
    patientId: string,
    now: Date = new Date(),
  ): Promise<void> {
    const patient = await this.prisma.patient.findFirst({
      where: { id: patientId, deletedAt: null },
      select: {
        id: true,
        userId: true,
        weeklyGoal: {
          select: {
            daysOfWeek: true,
            reminderTime: true,
            timezone: true,
            isEnabled: true,
            patientNotificationsEnabled: true,
          },
        },
      },
    });

    if (
      !patient ||
      !patient.weeklyGoal ||
      !patient.weeklyGoal.isEnabled ||
      !patient.weeklyGoal.patientNotificationsEnabled
    ) {
      return;
    }

    const progress = await this.progressService.getProgressForPatient(
      patient.id,
      patient.weeklyGoal,
      now,
    );

    if (!progress.isGoalMetThisWeek || progress.targetDaysPerWeek <= 0) {
      return;
    }

    const localNow = getLocalDateTimeInfo(now, progress.timezone);

    let logRecordId: string;
    try {
      const createdLog = await this.prisma.notificationDispatchLog.create({
        data: {
          patientId: patient.id,
          kind: 'GOAL_COMPLETED',
          weekKey: localNow.weekKey,
          referenceDate: 'WEEK',
          status: 'SKIPPED',
          targetCount: progress.targetDaysPerWeek,
          remainingCount: 0,
        },
        select: { id: true },
      });
      logRecordId = createdLog.id;
    } catch (error) {
      if (isPrismaUniqueConstraintError(error)) {
        // Já foi enviada (ou processada) nesta semana — garante idempotência
        return;
      }
      throw error;
    }

    const copy = buildWeeklyGoalCompletedMessage(progress.targetDaysPerWeek);
    const result = await this.fcmPushService.sendToUserAndroidDevices({
      userId: patient.userId,
      copy,
      data: {
        type: 'weekly_goal_completed',
        route: '/shell',
      },
    });

    const finalStatus = result.skippedNoTokens
      ? 'SKIPPED'
      : result.sentCount > 0
        ? 'SENT'
        : 'FAILED';

    await this.prisma.notificationDispatchLog.update({
      where: { id: logRecordId },
      data: {
        status: finalStatus,
        errorCode: result.firstErrorCode,
      },
    });

    this.logger.log(
      {
        event: 'weekly_goal_completed_notification_processed',
        patientId: patient.id,
        weekKey: localNow.weekKey,
        status: finalStatus,
        sentCount: result.sentCount,
      },
      'NotificationsService',
    );
  }
}
