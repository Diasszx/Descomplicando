import { NotificationsSchedulerService } from './notifications-scheduler.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { WeeklyGoalProgressService } from './weekly-goal-progress.service';
import type { FcmPushService } from './fcm-push.service';

describe('NotificationsSchedulerService', () => {
  // Segunda-feira 2026-12-21 18:02 America/Sao_Paulo = 21:02Z (dentro da janela de 5 min de 18:00)
  const mondayAt1802Brt = new Date('2026-12-21T21:02:00.000Z');

  function makeGoal() {
    return {
      patientId: 'patient-1',
      daysOfWeek: [1, 3, 5],
      reminderTime: '18:00',
      timezone: 'America/Sao_Paulo',
      isEnabled: true,
      patientNotificationsEnabled: true,
      patient: { userId: 'user-patient-1' },
    };
  }

  it('envia push progressivo quando está no dia/janela e o paciente ainda não jogou hoje', async () => {
    const prisma = {
      patientWeeklyGoal: {
        findMany: jest.fn().mockResolvedValue([makeGoal()]),
      },
      notificationDispatchLog: {
        create: jest.fn().mockResolvedValue({ id: 'log-1' }),
        update: jest.fn().mockResolvedValue({}),
      },
    } as unknown as PrismaService;

    const progressService = {
      getProgressForPatient: jest.fn().mockResolvedValue({
        isEnabled: true,
        daysOfWeek: [1, 3, 5],
        reminderTime: '18:00',
        timezone: 'America/Sao_Paulo',
        targetDaysPerWeek: 3,
        completedDaysThisWeek: 1,
        remainingDaysThisWeek: 2,
        isGoalMetThisWeek: false,
        completedToday: false,
        completedDatesThisWeek: ['2026-12-21'],
        weekStartDate: '2026-12-21',
        weekEndDate: '2026-12-27',
        patientNotificationsEnabled: true,
      }),
    } as unknown as WeeklyGoalProgressService;

    const fcmPushService = {
      sendToUserAndroidDevices: jest.fn().mockResolvedValue({
        sentCount: 1,
        failedCount: 0,
        skippedNoTokens: false,
        firstErrorCode: null,
      }),
    } as unknown as FcmPushService;

    const scheduler = new NotificationsSchedulerService(
      prisma,
      progressService,
      fcmPushService,
    );

    const summary = await scheduler.processDueReminders(mondayAt1802Brt);

    expect(summary).toEqual({ processed: 1, sent: 1 });
    expect(fcmPushService.sendToUserAndroidDevices).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-patient-1',
        copy: expect.objectContaining({
          title: 'Vamos continuar a meta da sua semana!',
        }),
      }),
    );
    expect(prisma.notificationDispatchLog.update).toHaveBeenCalledWith({
      where: { id: 'log-1' },
      data: { status: 'SENT', errorCode: null },
    });
  });

  it('não envia push quando paciente já jogou hoje ou já concluiu a meta semanal', async () => {
    const prisma = {
      patientWeeklyGoal: {
        findMany: jest.fn().mockResolvedValue([makeGoal()]),
      },
      notificationDispatchLog: {
        create: jest.fn(),
        update: jest.fn(),
      },
    } as unknown as PrismaService;

    const progressService = {
      getProgressForPatient: jest.fn().mockResolvedValue({
        isEnabled: true,
        daysOfWeek: [1, 3, 5],
        reminderTime: '18:00',
        timezone: 'America/Sao_Paulo',
        targetDaysPerWeek: 3,
        completedDaysThisWeek: 1,
        remainingDaysThisWeek: 2,
        isGoalMetThisWeek: false,
        completedToday: true,
        completedDatesThisWeek: ['2026-12-21'],
        weekStartDate: '2026-12-21',
        weekEndDate: '2026-12-27',
        patientNotificationsEnabled: true,
      }),
    } as unknown as WeeklyGoalProgressService;

    const fcmPushService = {
      sendToUserAndroidDevices: jest.fn(),
    } as unknown as FcmPushService;

    const scheduler = new NotificationsSchedulerService(
      prisma,
      progressService,
      fcmPushService,
    );

    const summary = await scheduler.processDueReminders(mondayAt1802Brt);

    expect(summary).toEqual({ processed: 0, sent: 0 });
    expect(fcmPushService.sendToUserAndroidDevices).not.toHaveBeenCalled();
  });

  it('respeita idempotência (P2002) e não duplica envio quando já foi SENT no mesmo dia', async () => {
    const prisma = {
      patientWeeklyGoal: {
        findMany: jest.fn().mockResolvedValue([makeGoal()]),
      },
      notificationDispatchLog: {
        create: jest.fn().mockRejectedValue({ code: 'P2002' }),
        findUnique: jest.fn().mockResolvedValue({ id: 'log-sent-1', status: 'SENT' }),
        update: jest.fn(),
      },
    } as unknown as PrismaService;

    const progressService = {
      getProgressForPatient: jest.fn().mockResolvedValue({
        isEnabled: true,
        daysOfWeek: [1, 3, 5],
        reminderTime: '18:00',
        timezone: 'America/Sao_Paulo',
        targetDaysPerWeek: 3,
        completedDaysThisWeek: 0,
        remainingDaysThisWeek: 3,
        isGoalMetThisWeek: false,
        completedToday: false,
        completedDatesThisWeek: [],
        weekStartDate: '2026-12-21',
        weekEndDate: '2026-12-27',
        patientNotificationsEnabled: true,
      }),
    } as unknown as WeeklyGoalProgressService;

    const fcmPushService = {
      sendToUserAndroidDevices: jest.fn(),
    } as unknown as FcmPushService;

    const scheduler = new NotificationsSchedulerService(
      prisma,
      progressService,
      fcmPushService,
    );

    const summary = await scheduler.processDueReminders(mondayAt1802Brt);

    expect(summary).toEqual({ processed: 0, sent: 0 });
    expect(fcmPushService.sendToUserAndroidDevices).not.toHaveBeenCalled();
  });

  it('tenta novamente no mesmo dia quando tentativa anterior ficou como SKIPPED', async () => {
    const prisma = {
      patientWeeklyGoal: {
        findMany: jest.fn().mockResolvedValue([makeGoal()]),
      },
      notificationDispatchLog: {
        create: jest.fn().mockRejectedValue({ code: 'P2002' }),
        findUnique: jest.fn().mockResolvedValue({ id: 'log-skipped-1', status: 'SKIPPED' }),
        update: jest.fn().mockResolvedValue({}),
      },
    } as unknown as PrismaService;

    const progressService = {
      getProgressForPatient: jest.fn().mockResolvedValue({
        isEnabled: true,
        daysOfWeek: [1, 3, 5],
        reminderTime: '18:00',
        timezone: 'America/Sao_Paulo',
        targetDaysPerWeek: 3,
        completedDaysThisWeek: 0,
        remainingDaysThisWeek: 3,
        isGoalMetThisWeek: false,
        completedToday: false,
        completedDatesThisWeek: [],
        weekStartDate: '2026-12-21',
        weekEndDate: '2026-12-27',
        patientNotificationsEnabled: true,
      }),
    } as unknown as WeeklyGoalProgressService;

    const fcmPushService = {
      sendToUserAndroidDevices: jest.fn().mockResolvedValue({
        sentCount: 1,
        failedCount: 0,
        skippedNoTokens: false,
        firstErrorCode: null,
      }),
    } as unknown as FcmPushService;

    const scheduler = new NotificationsSchedulerService(
      prisma,
      progressService,
      fcmPushService,
    );

    const summary = await scheduler.processDueReminders(mondayAt1802Brt);

    expect(summary).toEqual({ processed: 1, sent: 1 });
    expect(fcmPushService.sendToUserAndroidDevices).toHaveBeenCalledTimes(1);
    expect(prisma.notificationDispatchLog.update).toHaveBeenCalledWith({
      where: { id: 'log-skipped-1' },
      data: { status: 'SENT', errorCode: null },
    });
  });
});
