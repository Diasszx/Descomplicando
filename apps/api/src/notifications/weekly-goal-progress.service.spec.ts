import {
  WeeklyGoalProgressService,
  getLocalDateTimeInfo,
} from './weekly-goal-progress.service';
import type { PrismaService } from '../prisma/prisma.service';

function createPrismaMock(sessions: Array<{ patientId?: string; endedAt: Date | null }> = []) {
  return {
    patientWeeklyGoal: {
      findUnique: jest.fn().mockResolvedValue(null),
    },
    gameSession: {
      findMany: jest.fn().mockResolvedValue(sessions),
    },
  } as unknown as PrismaService;
}

describe('WeeklyGoalProgressService', () => {
  it('calcula 1 crédito por dia calendário mesmo com múltiplas sessões no mesmo dia', async () => {
    // Quarta-feira 2026-12-23 15:00 America/Sao_Paulo = 18:00Z
    const now = new Date('2026-12-23T18:00:00.000Z');
    const prisma = createPrismaMock([
      { endedAt: new Date('2026-12-21T13:00:00.000Z') }, // seg 10:00 BRT
      { endedAt: new Date('2026-12-21T19:00:00.000Z') }, // seg 16:00 BRT (mesmo dia)
      { endedAt: new Date('2026-12-21T23:30:00.000Z') }, // seg 20:30 BRT (mesmo dia)
      { endedAt: new Date('2026-12-22T15:00:00.000Z') }, // ter 12:00 BRT (dia fora da agenda seg/qua/sex)
    ]);

    const service = new WeeklyGoalProgressService(prisma);
    const progress = await service.getProgressForPatient(
      'patient-1',
      {
        daysOfWeek: [1, 3, 5],
        reminderTime: '18:00',
        timezone: 'America/Sao_Paulo',
        isEnabled: true,
        patientNotificationsEnabled: true,
      },
      now,
    );

    expect(progress.targetDaysPerWeek).toBe(3);
    expect(progress.completedDaysThisWeek).toBe(2);
    expect(progress.remainingDaysThisWeek).toBe(1);
    expect(progress.isGoalMetThisWeek).toBe(false);
    expect(progress.completedToday).toBe(false);
    expect(progress.completedDatesThisWeek).toEqual(['2026-12-21', '2026-12-22']);
    expect(progress.weekStartDate).toBe('2026-12-21');
    expect(progress.weekEndDate).toBe('2026-12-27');
  });

  it('filtra apenas sessões CASA_REMOTO e COMPLETED não deletadas na consulta ao banco', async () => {
    const prisma = createPrismaMock([]);
    const service = new WeeklyGoalProgressService(prisma);
    const now = new Date('2026-12-23T18:00:00.000Z');

    await service.getProgressForPatient(
      'patient-1',
      {
        daysOfWeek: [1, 3, 5],
        reminderTime: '18:00',
        timezone: 'America/Sao_Paulo',
        isEnabled: true,
        patientNotificationsEnabled: true,
      },
      now,
    );

    expect(prisma.gameSession.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          patientId: 'patient-1',
          origin: 'CASA_REMOTO',
          status: 'COMPLETED',
          deletedAt: null,
        }),
      }),
    );
  });

  it('reinicia a contagem na virada de domingo 23:59 para segunda 00:00 em America/Sao_Paulo', () => {
    // Segunda 2026-12-21 00:05 BRT = 2026-12-21T03:05:00Z
    const mondayEarly = new Date('2026-12-21T03:05:00.000Z');
    const localInfo = getLocalDateTimeInfo(mondayEarly, 'America/Sao_Paulo');
    expect(localInfo.dateStr).toBe('2026-12-21');
    expect(localInfo.isoWeekday).toBe(1);
    expect(localInfo.weekStartDate).toBe('2026-12-21');

    const service = new WeeklyGoalProgressService(createPrismaMock());
    const progress = service.buildProgressFromCompletedDates(
      {
        daysOfWeek: [1, 3, 5],
        reminderTime: '18:00',
        timezone: 'America/Sao_Paulo',
        isEnabled: true,
        patientNotificationsEnabled: true,
      },
      ['2026-12-20'], // domingo anterior
      mondayEarly,
    );

    expect(progress.completedDaysThisWeek).toBe(0);
    expect(progress.remainingDaysThisWeek).toBe(3);
  });

  it('marca isGoalMetThisWeek = true e remaining = 0 quando meta é atingida ou reduzida', () => {
    const now = new Date('2026-12-24T15:00:00.000Z');
    const service = new WeeklyGoalProgressService(createPrismaMock());
    const progress = service.buildProgressFromCompletedDates(
      {
        daysOfWeek: [1, 3],
        reminderTime: '18:00',
        timezone: 'America/Sao_Paulo',
        isEnabled: true,
        patientNotificationsEnabled: true,
      },
      ['2026-12-21', '2026-12-22', '2026-12-24'],
      now,
    );

    expect(progress.targetDaysPerWeek).toBe(2);
    expect(progress.completedDaysThisWeek).toBe(3);
    expect(progress.remainingDaysThisWeek).toBe(0);
    expect(progress.isGoalMetThisWeek).toBe(true);
    expect(progress.completedToday).toBe(true);
  });

  it('calcula progresso em lote para múltiplos pacientes sem N+1', async () => {
    const now = new Date('2026-12-23T18:00:00.000Z');
    const prisma = createPrismaMock([
      { patientId: 'p1', endedAt: new Date('2026-12-21T15:00:00.000Z') },
      { patientId: 'p2', endedAt: new Date('2026-12-22T15:00:00.000Z') },
    ]);
    const service = new WeeklyGoalProgressService(prisma);

    const map = await service.getProgressMapForPatients(
      [
        {
          id: 'p1',
          weeklyGoal: {
            daysOfWeek: [1, 3, 5],
            reminderTime: '18:00',
            timezone: 'America/Sao_Paulo',
            isEnabled: true,
            patientNotificationsEnabled: true,
          },
        },
        {
          id: 'p2',
          weeklyGoal: null,
        },
      ],
      now,
    );

    expect(prisma.gameSession.findMany).toHaveBeenCalledTimes(1);
    expect(map.get('p1')?.completedDaysThisWeek).toBe(1);
    expect(map.get('p1')?.remainingDaysThisWeek).toBe(2);
    expect(map.get('p2')?.isEnabled).toBe(false);
    expect(map.get('p2')?.targetDaysPerWeek).toBe(0);
  });
});
