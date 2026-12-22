export interface PushNotificationCopy {
  title: string;
  body: string;
}

/**
 * Constrói mensagens lúdicas e progressivas em português do Brasil para lembretes
 * de meta semanal e celebração de conclusão.
 *
 * Regra de privacidade (FR-016): NUNCA incluir nome do paciente, diagnósticos
 * ou informações clínicas sensíveis no título ou no corpo da notificação.
 */
export function buildWeeklyReminderMessage(input: {
  targetDaysPerWeek: number;
  completedDaysThisWeek: number;
}): PushNotificationCopy {
  const target = Math.max(1, Math.min(7, Math.floor(input.targetDaysPerWeek)));
  const completed = Math.max(0, Math.min(target, Math.floor(input.completedDaysThisWeek)));
  const remaining = Math.max(1, target - completed);

  if (target === 1) {
    return {
      title: 'Hora de jogar!',
      body: 'Vamos completar a sua prática da semana no FonoGames!',
    };
  }

  if (completed === 0) {
    return {
      title: 'Vamos começar a meta da semana!',
      body: `Faltam ${remaining} dias para concluir sua meta da semana. Que tal começar hoje?`,
    };
  }

  if (remaining === 1) {
    return {
      title: 'Estamos quase terminando a meta!',
      body: 'Falta só 1 dia para completar sua meta da semana. Você consegue!',
    };
  }

  return {
    title: 'Vamos continuar a meta da sua semana!',
    body: `Você já completou ${completed} de ${target} dias. Faltam ${remaining} dias para fechar a semana!`,
  };
}

export function buildWeeklyGoalCompletedMessage(targetDaysPerWeek: number): PushNotificationCopy {
  const target = Math.max(1, Math.min(7, Math.floor(targetDaysPerWeek)));
  const dayLabel = target === 1 ? '1 dia' : `${target} dias`;

  return {
    title: 'Parabéns! Meta da semana concluída!',
    body: `Você completou ${dayLabel} de prática nesta semana. Continue assim!`,
  };
}
