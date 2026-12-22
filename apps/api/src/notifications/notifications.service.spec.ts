import { ForbiddenException } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { WeeklyGoalProgressService } from './weekly-goal-progress.service';
import type { FcmPushService } from './fcm-push.service';
import type { CurrentAuthUser } from '../auth/decorators/current-user.decorator';

const patientActor: CurrentAuthUser = {
  id: 'user-patient-1',
  firebaseUid: 'fb-patient-1',
  email: 'paciente@fono.dev',
  name: 'Paciente Teste',
  role: 'PACIENTE',
  status: 'ACTIVE',
  emailVerified: true,
  mustChangePassword: false,
  mfaEnabled: false,
  mfaRequired: false,
  mfaVerifiedForCurrentLogin: false,
  nextStep: 'READY',
  lastLoginAt: null,
  firebaseAuthTime: 1700000000,
};

const professionalActor: CurrentAuthUser = {
  ...patientActor,
  id: 'user-prof-1',
  role: 'PROFISSIONAL',
};

describe('NotificationsService', () => {
  it('bloqueia acesso a getMyWeeklyGoalProgress para perfil não-PACIENTE (403)', async () => {
    const service = new NotificationsService(
      {} as PrismaService,
      {} as WeeklyGoalProgressService,
      {} as FcmPushService,
    );

    await expect(service.getMyWeeklyGoalProgress(professionalActor)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('atualiza apenas patientNotificationsEnabled sem alterar dias/horário da meta', async () => {
    const upsert = jest.fn().mockResolvedValue({
      daysOfWeek: [1, 3, 5],
      reminderTime: '18:00',
      timezone: 'America/Sao_Paulo',
      isEnabled: true,
      patientNotificationsEnabled: false,
    });

    const prisma = {
      patient: {
        findFirst: jest.fn().mockResolvedValue({ id: 'patient-1' }),
      },
      patientWeeklyGoal: {
        upsert,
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
        patientNotificationsEnabled: false,
      }),
    } as unknown as WeeklyGoalProgressService;

    const service = new NotificationsService(prisma, progressService, {} as FcmPushService);

    const result = await service.updateMyNotificationPreferences(patientActor, {
      patientNotificationsEnabled: false,
    });

    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { patientId: 'patient-1' },
        update: { patientNotificationsEnabled: false },
      }),
    );
    expect(result.patientNotificationsEnabled).toBe(false);
    expect(result.daysOfWeek).toEqual([1, 3, 5]);
  });

  it('envia push único de parabéns quando a meta semanal é atingida e ignora duplicidade', async () => {
    const createLog = jest
      .fn()
      .mockResolvedValueOnce({ id: 'log-goal-1' })
      .mockRejectedValueOnce({ code: 'P2002' });

    const prisma = {
      patient: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'patient-1',
          userId: 'user-patient-1',
          weeklyGoal: {
            daysOfWeek: [1, 3, 5],
            reminderTime: '18:00',
            timezone: 'America/Sao_Paulo',
            isEnabled: true,
            patientNotificationsEnabled: true,
          },
        }),
      },
      notificationDispatchLog: {
        create: createLog,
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
        completedDaysThisWeek: 3,
        remainingDaysThisWeek: 0,
        isGoalMetThisWeek: true,
        completedToday: true,
        completedDatesThisWeek: ['2026-12-21', '2026-12-22', '2026-12-23'],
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

    const service = new NotificationsService(prisma, progressService, fcmPushService);

    await service.notifyWeeklyGoalCompletedIfNeeded('patient-1');
    await service.notifyWeeklyGoalCompletedIfNeeded('patient-1');

    expect(fcmPushService.sendToUserAndroidDevices).toHaveBeenCalledTimes(1);
  });
});
