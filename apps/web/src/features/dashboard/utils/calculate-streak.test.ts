import { describe, expect, it } from 'vitest';
import { calculateConsecutiveSessionDays } from './calculate-streak';

describe('calculateConsecutiveSessionDays', () => {
  it('retorna 0 quando não há sessões', () => {
    expect(calculateConsecutiveSessionDays([], new Date(2026, 11, 23, 10, 0))).toBe(0);
  });

  it('conta dias consecutivos encerrando hoje', () => {
    const now = new Date(2026, 11, 23, 10, 0);
    const sessions = [
      { startedAt: new Date(2026, 11, 23, 9, 0).toISOString() },
      { startedAt: new Date(2026, 11, 22, 14, 0).toISOString() },
      { startedAt: new Date(2026, 11, 22, 16, 0).toISOString() },
      { startedAt: new Date(2026, 11, 21, 11, 0).toISOString() },
      { startedAt: new Date(2026, 11, 18, 10, 0).toISOString() },
    ];

    expect(calculateConsecutiveSessionDays(sessions, now)).toBe(3);
  });

  it('mantém sequência ativa quando última sessão foi ontem', () => {
    const now = new Date(2026, 11, 23, 10, 0);
    const sessions = [
      { startedAt: new Date(2026, 11, 22, 18, 0).toISOString() },
      { startedAt: new Date(2026, 11, 21, 18, 0).toISOString() },
    ];

    expect(calculateConsecutiveSessionDays(sessions, now)).toBe(2);
  });

  it('retorna 0 quando a última sessão ocorreu há mais de um dia', () => {
    const now = new Date(2026, 11, 23, 10, 0);
    const sessions = [{ startedAt: new Date(2026, 11, 20, 12, 0).toISOString() }];

    expect(calculateConsecutiveSessionDays(sessions, now)).toBe(0);
  });
});
