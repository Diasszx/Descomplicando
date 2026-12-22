import type {
  GameMechanicType,
  PatientAgeGroup,
  PatientSummary,
  TherapeuticPlanStatus,
} from '@fono/shared';

export type { PatientSummary };

export const MECHANIC_LABELS: Record<GameMechanicType, string> = {
  ASSOCIACAO: 'Associação',
  MEMORIA: 'Memória',
  SEQUENCIA: 'Sequência',
};

export const PLAN_STATUS_LABELS: Record<TherapeuticPlanStatus, string> = {
  ACTIVE: 'Ativo',
  PAUSED: 'Pausado',
  COMPLETED: 'Concluído',
};

export function calculateAgeYears(birthDateIso: string): number | null {
  const parts = birthDateIso.split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];
  if (!year || !month || !day) {
    return null;
  }

  const now = new Date();
  let age = now.getFullYear() - year;
  const monthDiff = now.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < day)) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

export function formatPatientAgeLabel(birthDateIso: string): string {
  const age = calculateAgeYears(birthDateIso);
  if (age === null) {
    return 'Idade não informada';
  }
  if (age === 0) {
    return 'Menor de 1 ano';
  }
  return age === 1 ? '1 ano' : `${age} anos`;
}

export function inferAgeGroupFromBirthDate(birthDateIso: string): PatientAgeGroup {
  const age = calculateAgeYears(birthDateIso);
  if (age === null) {
    return 'Escolar (6-9)';
  }
  if (age <= 5) {
    return 'Infantil I (3-5)';
  }
  if (age <= 9) {
    return 'Escolar (6-9)';
  }
  if (age <= 14) {
    return 'Juvenil (10-14)';
  }
  return 'Adolescente/Adulto (15+)';
}

export function formatPatientLastLogin(lastLoginAt: string | null): string {
  if (!lastLoginAt) {
    return 'Primeiro acesso pendente';
  }
  const parsed = new Date(lastLoginAt);
  if (Number.isNaN(parsed.getTime())) {
    return 'Primeiro acesso pendente';
  }
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}
