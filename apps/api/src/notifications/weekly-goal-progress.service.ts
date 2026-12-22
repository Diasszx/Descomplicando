import { Injectable } from '@nestjs/common';
import {
  DEFAULT_WEEKLY_GOAL_TIMEZONE,
  type WeeklyGoalProgress,
} from '@fono/shared';
import { PrismaService } from '../prisma/prisma.service';

export interface WeeklyGoalConfigRecord {
  daysOfWeek: number[];
  reminderTime: string | null;
  timezone: string;
  isEnabled: boolean;
  patientNotificationsEnabled: boolean;
}

export interface LocalDateTimeInfo {
  /** YYYY-MM-DD no fuso especificado */
  dateStr: string;
  /** Dia ISO da semana: 1 (segunda) .. 7 (domingo) */
  isoWeekday: number;
  /** Hora local 0..23 */
  hour: number;
  /** Minuto local 0..59 */
  minute: number;
  /** Minutos desde 00:00 (0..1439) */
  minutesOfDay: number;
  /** Segunda-feira da semana atual (YYYY-MM-DD) */
  weekStartDate: string;
  /** Domingo da semana atual (YYYY-MM-DD) */
  weekEndDate: string;
  /** Chave ISO semanal YYYY-Www (ex.: 2026-W52) */
  weekKey: string;
}

const WEEKDAY_SHORT_TO_ISO: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function addDaysToIsoDate(dateStr: string, deltaDays: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, (day ?? 1) + deltaDays));
  return `${utc.getUTCFullYear()}-${pad2(utc.getUTCMonth() + 1)}-${pad2(utc.getUTCDate())}`;
}

function computeIsoWeekKey(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const isoYear = utc.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${isoYear}-W${pad2(weekNo)}`;
}

export function getLocalDateTimeInfo(
  date: Date,
  timezone = DEFAULT_WEEKLY_GOAL_TIMEZONE,
): LocalDateTimeInfo {
  const safeTimezone = timezone.trim() || DEFAULT_WEEKLY_GOAL_TIMEZONE;
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: safeTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  const parts = formatter.formatToParts(date);
  const getPart = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((part) => part.type === type)?.value ?? '';

  const year = getPart('year');
  const month = getPart('month');
  const day = getPart('day');
  const weekdayShort = getPart('weekday');
  const hour = Number(getPart('hour'));
  const minute = Number(getPart('minute'));

  const dateStr = `${year}-${month}-${day}`;
  const isoWeekday = WEEKDAY_SHORT_TO_ISO[weekdayShort] ?? 1;
  const weekStartDate = addDaysToIsoDate(dateStr, -(isoWeekday - 1));
  const weekEndDate = addDaysToIsoDate(weekStartDate, 6);
  const weekKey = computeIsoWeekKey(dateStr);

  return {
    dateStr,
    isoWeekday,
    hour,
    minute,
    minutesOfDay: hour * 60 + minute,
    weekStartDate,
    weekEndDate,
    weekKey,
  };
}

export function toLocalIsoDate(
  date: Date,
  timezone = DEFAULT_WEEKLY_GOAL_TIMEZONE,
): string {
  return getLocalDateTimeInfo(date, timezone).dateStr;
}

@Injectable()
export class WeeklyGoalProgressService {
  constructor(private readonly prisma: PrismaService) {}

  buildProgressFromCompletedDates(
    config: WeeklyGoalConfigRecord | null,
    completedDatesInWeek: Iterable<string>,
    now: Date = new Date(),
  ): WeeklyGoalProgress {
    const timezone = config?.timezone || DEFAULT_WEEKLY_GOAL_TIMEZONE;
    const localNow = getLocalDateTimeInfo(now, timezone);

    const daysOfWeek = config
      ? Array.from(new Set(config.daysOfWeek)).sort((a, b) => a - b)
      : [];
    const isEnabled = Boolean(config?.isEnabled && daysOfWeek.length > 0 && config.reminderTime);
    const targetDaysPerWeek = isEnabled ? daysOfWeek.length : 0;

    const validDates = new Set<string>();
    for (const dateStr of completedDatesInWeek) {
      if (dateStr >= localNow.weekStartDate && dateStr <= localNow.weekEndDate) {
        validDates.add(dateStr);
      }
    }

    const completedDatesThisWeek = Array.from(validDates).sort();
    const completedDaysThisWeek = Math.min(7, completedDatesThisWeek.length);
    const remainingDaysThisWeek =
      targetDaysPerWeek > 0 ? Math.max(0, targetDaysPerWeek - completedDaysThisWeek) : 0;
    const isGoalMetThisWeek =
      targetDaysPerWeek > 0 && completedDaysThisWeek >= targetDaysPerWeek;
    const completedToday = validDates.has(localNow.dateStr);

    return {
      isEnabled,
      daysOfWeek,
      reminderTime: isEnabled ? (config?.reminderTime ?? null) : null,
      timezone,
      targetDaysPerWeek,
      completedDaysThisWeek,
      remainingDaysThisWeek,
      isGoalMetThisWeek,
      completedToday,
      completedDatesThisWeek,
      weekStartDate: localNow.weekStartDate,
      weekEndDate: localNow.weekEndDate,
      patientNotificationsEnabled: config?.patientNotificationsEnabled ?? true,
    };
  }

  async getProgressForPatient(
    patientId: string,
    configOverride?: WeeklyGoalConfigRecord | null,
    now: Date = new Date(),
  ): Promise<WeeklyGoalProgress> {
    const config =
      configOverride !== undefined
        ? configOverride
        : await this.prisma.patientWeeklyGoal.findUnique({
            where: { patientId },
            select: {
              daysOfWeek: true,
              reminderTime: true,
              timezone: true,
              isEnabled: true,
              patientNotificationsEnabled: true,
            },
          });

    const timezone = config?.timezone || DEFAULT_WEEKLY_GOAL_TIMEZONE;
    // Busca com margem de 9 dias em UTC para cobrir qualquer diferença de fuso horário
    const querySince = new Date(now.getTime() - 9 * 24 * 60 * 60 * 1000);

    const sessions = await this.prisma.gameSession.findMany({
      where: {
        patientId,
        origin: 'CASA_REMOTO',
        status: 'COMPLETED',
        deletedAt: null,
        endedAt: { gte: querySince },
      },
      select: {
        endedAt: true,
      },
    });

    const dates = sessions
      .filter((session): session is { endedAt: Date } => session.endedAt !== null)
      .map((session) => toLocalIsoDate(session.endedAt, timezone));

    return this.buildProgressFromCompletedDates(config, dates, now);
  }

  async getProgressMapForPatients(
    patients: Array<{ id: string; weeklyGoal: WeeklyGoalConfigRecord | null }>,
    now: Date = new Date(),
  ): Promise<Map<string, WeeklyGoalProgress>> {
    const result = new Map<string, WeeklyGoalProgress>();
    if (patients.length === 0) {
      return result;
    }

    const patientIds = patients.map((item) => item.id);
    const querySince = new Date(now.getTime() - 9 * 24 * 60 * 60 * 1000);

    const sessions = await this.prisma.gameSession.findMany({
      where: {
        patientId: { in: patientIds },
        origin: 'CASA_REMOTO',
        status: 'COMPLETED',
        deletedAt: null,
        endedAt: { gte: querySince },
      },
      select: {
        patientId: true,
        endedAt: true,
      },
    });

    const datesByPatient = new Map<string, Date[]>();
    for (const session of sessions) {
      if (!session.patientId || !session.endedAt) {
        continue;
      }
      const list = datesByPatient.get(session.patientId) ?? [];
      list.push(session.endedAt);
      datesByPatient.set(session.patientId, list);
    }

    for (const patient of patients) {
      const timezone = patient.weeklyGoal?.timezone || DEFAULT_WEEKLY_GOAL_TIMEZONE;
      const endedDates = datesByPatient.get(patient.id) ?? [];
      const localDates = endedDates.map((endedAt) => toLocalIsoDate(endedAt, timezone));
      result.set(
        patient.id,
        this.buildProgressFromCompletedDates(patient.weeklyGoal, localDates, now),
      );
    }

    return result;
  }
}
