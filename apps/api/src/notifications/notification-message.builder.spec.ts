import {
  buildWeeklyGoalCompletedMessage,
  buildWeeklyReminderMessage,
} from './notification-message.builder';

describe('notification-message.builder', () => {
  it('gera mensagem coerente para meta de 1x (0/1)', () => {
    const msg = buildWeeklyReminderMessage({
      targetDaysPerWeek: 1,
      completedDaysThisWeek: 0,
    });

    expect(msg.title).toContain('Hora de jogar');
    expect(msg.body).toContain('prática da semana');
  });

  it('gera mensagem de início para 0/3 (faltando 3)', () => {
    const msg = buildWeeklyReminderMessage({
      targetDaysPerWeek: 3,
      completedDaysThisWeek: 0,
    });

    expect(msg.title).toBe('Vamos começar a meta da semana!');
    expect(msg.body).toContain('Faltam 3 dias');
  });

  it('gera mensagem de continuidade para 1/3 (faltando 2)', () => {
    const msg = buildWeeklyReminderMessage({
      targetDaysPerWeek: 3,
      completedDaysThisWeek: 1,
    });

    expect(msg.title).toBe('Vamos continuar a meta da sua semana!');
    expect(msg.body).toContain('1 de 3');
    expect(msg.body).toContain('Faltam 2 dias');
  });

  it('gera mensagem de continuidade dinâmica para metas maiores (ex.: 1/5 -> faltam 4)', () => {
    const msg = buildWeeklyReminderMessage({
      targetDaysPerWeek: 5,
      completedDaysThisWeek: 1,
    });

    expect(msg.title).toBe('Vamos continuar a meta da sua semana!');
    expect(msg.body).toContain('Faltam 4 dias');
  });

  it('gera mensagem de reta final quando falta exatamente 1 dia (2/3)', () => {
    const msg = buildWeeklyReminderMessage({
      targetDaysPerWeek: 3,
      completedDaysThisWeek: 2,
    });

    expect(msg.title).toBe('Estamos quase terminando a meta!');
    expect(msg.body).toContain('Falta só 1 dia');
  });

  it('gera mensagem de parabéns ao concluir a meta semanal', () => {
    const msg = buildWeeklyGoalCompletedMessage(3);

    expect(msg.title).toContain('Parabéns');
    expect(msg.body).toContain('3 dias');
  });
});
