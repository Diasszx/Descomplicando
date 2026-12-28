import type { ReactNode } from 'react';
import { CalendarDays, FileBarChart2, Gamepad2, Home, Users } from 'lucide-react';
import { ROLE_HOME_ROUTES, type UserRole } from '@fono/shared';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { RoleHomeShell, type RoleNavItem } from '@/features/auth/components/role-home-shell';
import { usePatients } from '@/features/patients/hooks/use-patients';

const ROLE_LABELS: Partial<Record<UserRole, string>> = {
  ADMIN: 'Gestão do Sistema',
  PACIENTE: 'Meu Plano Terapêutico',
};

export interface GamesAppShellProps {
  pageTitle?: string | undefined;
  pageSubtitle?: string | undefined;
  children: ReactNode;
}

export function GamesAppShell({ pageTitle, pageSubtitle, children }: GamesAppShellProps) {
  const { session } = useAuth();
  const role: UserRole = session?.user.role ?? 'AUTONOMO';
  const homeRoute = ROLE_HOME_ROUTES[role];
  const canManagePatients = role === 'PROFISSIONAL' || role === 'AUTONOMO';
  const patientsQuery = usePatients(canManagePatients);
  const patientsCount = patientsQuery.data?.items.length;

  const navItems: RoleNavItem[] = [
    { id: 'home', label: 'Painel Inicial', icon: Home, to: homeRoute },
    ...(canManagePatients
      ? [
          {
            id: 'patients',
            label: 'Pacientes',
            icon: Users,
            to: '/pacientes',
            ...(typeof patientsCount === 'number' ? { badge: patientsCount } : {}),
          },
        ]
      : []),
    { id: 'games', label: 'Jogos & Exercícios', icon: Gamepad2, to: '/jogos' },
    { id: 'calendar', label: 'Calendário', icon: CalendarDays, to: '/calendario' },
    { id: 'history', label: 'Relatórios / Dashboard', icon: FileBarChart2, to: '/jogos/historico' },
  ];

  const roleLabel = ROLE_LABELS[role];

  return (
    <RoleHomeShell
      {...(roleLabel ? { roleLabel } : {})}
      {...(pageTitle ? { pageTitle } : {})}
      {...(pageSubtitle ? { pageSubtitle } : {})}
      navItems={navItems}
      showOptionalMfaAction={role === 'PACIENTE' || role === 'AUTONOMO'}
    >
      {children}
    </RoleHomeShell>
  );
}
