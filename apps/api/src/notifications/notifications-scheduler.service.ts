import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { StructuredLoggerService } from '../common/logger/structured-logger.service';
import {
  WeeklyGoalProgressService,
  getLocalDateTimeInfo,
} from './weekly-goal-progress.service';
import { buildWeeklyReminderMessage } from './notification-message.builder';
import { FcmPushService } from './fcm-push.service';

const DISPATCH_WINDOW_MINUTES = 5;

function parseReminderMinutes(reminderTime: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(reminderTime.trim());
  if (!match) {
    return null;
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour * 60 + minute;
}

function isPrismaUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'P2002'
  );
}

@Injectable()
export class NotificationsSchedulerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new StructuredLoggerService();
  private isRunning = false;
  private intervalHandle: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly progressService: WeeklyGoalProgressService,
    private readonly fcmPushService: FcmPushService,
  ) {}

  onModuleInit(): void {
    if (!env.NOTIFICATIONS_SCHEDULER_ENABLED) {
      return;
    }

    this.intervalHandle = setInterval(() => {
      void this.handleCron();
    }, 60_000);
    this.intervalHandle.unref();
  }

  onModuleDestroy(): void {
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
      this.intervalHandle = null;
    }
  }

  async handleCron(): Promise<void> {
    if (!env.NOTIFICATIONS_SCHEDULER_ENABLED || this.isRunning) {
      return;
    }

    this.isRunning = true;
    try {
      await this.processDueReminders(new Date());
    } catch (error) {
      this.logger.warn(
        {
          event: 'weekly_goal_scheduler_cycle_error',
          message: error instanceof Error ? error.message : 'unknown_error',
        },
        'NotificationsSchedulerService',
      );
    } finally {
      this.isRunning = false;
    }
  }

  async processDueReminders(now: Date = new Date()): Promise<{ processed: number; sent: number }> {
    const activeGoals = await this.prisma.patientWeeklyGoal.findMany({
      where: {
        isEnabled: true,
        patientNotificationsEnabled: true,
        reminderTime: { not: null },
        patient: {
          deletedAt: null,
          user: {
            status: 'ACTIVE',
            deletedAt: null,
          },
        },
      },
      select: {
        patientId: true,
        daysOfWeek: true,
        reminderTime: true,
        timezone: true,
        isEnabled: true,
        patientNotificationsEnabled: true,
        patient: {
          select: {
            userId: true,
          },
        },
      },
    });

    let processed = 0;
    let sent = 0;

    for (const goal of activeGoals) {
      if (!goal.reminderTime || goal.daysOfWeek.length === 0) {
        continue;
      }

      const targetMinutes = parseReminderMinutes(goal.reminderTime);
      if (targetMinutes === null) {
        continue;
      }

      const localNow = getLocalDateTimeInfo(now, goal.timezone);
      if (!goal.daysOfWeek.includes(localNow.isoWeekday)) {
        continue;
      }

      const elapsedMinutes = localNow.minutesOfDay - targetMinutes;
      if (elapsedMinutes < 0 || elapsedMinutes > DISPATCH_WINDOW_MINUTES) {
        continue;
      }

      const progress = await this.progressService.getProgressForPatient(
        goal.patientId,
        {
          daysOfWeek: goal.daysOfWeek,
          reminderTime: goal.reminderTime,
          timezone: goal.timezone,
          isEnabled: goal.isEnabled,
          patientNotificationsEnabled: goal.patientNotificationsEnabled,
        },
        now,
      );

      // Regras de supressão (FR-007): não envia se já bateu a meta ou já jogou hoje
      if (progress.isGoalMetThisWeek || progress.completedToday || progress.targetDaysPerWeek <= 0) {
        continue;
      }

      let logId: string;
      try {
        const log = await this.prisma.notificationDispatchLog.create({
          data: {
            patientId: goal.patientId,
            kind: 'DAILY_REMINDER',
            weekKey: localNow.weekKey,
            referenceDate: localNow.dateStr,
            status: 'SKIPPED',
            targetCount: progress.targetDaysPerWeek,
            remainingCount: progress.remainingDaysThisWeek,
          },
          select: { id: true },
        });
        logId = log.id;
      } catch (error) {
        if (isPrismaUniqueConstraintError(error)) {
          const existing = await this.prisma.notificationDispatchLog.findUnique({
            where: {
              patientId_kind_weekKey_referenceDate: {
                patientId: goal.patientId,
                kind: 'DAILY_REMINDER',
                weekKey: localNow.weekKey,
                referenceDate: localNow.dateStr,
              },
            },
            select: { id: true, status: true },
          });

          // Idempotência: só bloqueia reenvio no mesmo dia se já houve entrega confirmada (SENT).
          // Se anteriormente foi SKIPPED (ex.: sem token ainda) ou FAILED, permite nova tentativa.
          if (!existing || existing.status === 'SENT') {
            continue;
          }
          logId = existing.id;
        } else {
          throw error;
        }
      }

      processed += 1;

      const copy = buildWeeklyReminderMessage({
        targetDaysPerWeek: progress.targetDaysPerWeek,
        completedDaysThisWeek: progress.completedDaysThisWeek,
      });

      const result = await this.fcmPushService.sendToUserAndroidDevices({
        userId: goal.patient.userId,
        copy,
        data: {
          type: 'weekly_goal_reminder',
          route: '/shell',
          remainingDays: String(progress.remainingDaysThisWeek),
          targetDays: String(progress.targetDaysPerWeek),
        },
      });

      const finalStatus = result.skippedNoTokens
        ? 'SKIPPED'
        : result.sentCount > 0
          ? 'SENT'
          : 'FAILED';

      if (finalStatus === 'SENT') {
        sent += 1;
      }

      await this.prisma.notificationDispatchLog.update({
        where: { id: logId },
        data: {
          status: finalStatus,
          errorCode: result.firstErrorCode,
        },
      });

      this.logger.log(
        {
          event: 'weekly_goal_reminder_processed',
          patientId: goal.patientId,
          weekKey: localNow.weekKey,
          referenceDate: localNow.dateStr,
          remainingDays: progress.remainingDaysThisWeek,
          status: finalStatus,
          sentCount: result.sentCount,
        },
        'NotificationsSchedulerService',
      );
    }

    return { processed, sent };
  }
}
