export interface StreakSessionItem {
  startedAt: string;
  completedAt?: string | null;
}

function toLocalDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Calcula a quantidade de dias consecutivos com sessões registradas.
 * Conta a partir de hoje se houver sessão no dia atual; caso contrário,
 * inicia em ontem para não zerar a sequência antes do fim do dia.
 */
export function calculateConsecutiveSessionDays(
  sessions: ReadonlyArray<StreakSessionItem>,
  now: Date = new Date(),
): number {
  if (sessions.length === 0) return 0;

  const uniqueDays = new Set<string>();
  for (const session of sessions) {
    const raw = session.completedAt ?? session.startedAt;
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      uniqueDays.add(toLocalDayKey(parsed));
    }
  }

  if (uniqueDays.size === 0) return 0;

  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!uniqueDays.has(toLocalDayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!uniqueDays.has(toLocalDayKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (uniqueDays.has(toLocalDayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}
