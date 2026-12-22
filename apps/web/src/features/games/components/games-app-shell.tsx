import type { ReactNode } from 'react';
import { Gamepad2, History, Home, Users } from 'lucide-react';
import { ROLE_HOME_ROUTES, type UserRole } from '@fono/shared';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { RoleHomeShell, type RoleNavItem } from '@/features/auth/components/role-home-shell';

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Gestão do Sistema',
  PROFISSIONAL: 'Área Clínica',
  PACIENTE: 'Meu Plano',
  AUTONOMO: 'Uso Autônomo',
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

  const navItems: RoleNavItem[] = [
    { id: 'home', label: 'Início', icon: Home, to: homeRoute },
    ...(role === 'PROFISSIONAL'
      ? [{ id: 'patients', label: 'Meus Pacientes', icon: Users, to: '/pacientes' }]
      : []),
    { id: 'games', label: 'Jogos', icon: Gamepad2, to: '/jogos' },
    { id: 'history', label: 'Histórico', icon: History, to: '/jogos/historico' },
  ];

  return (
    <RoleHomeShell
      roleLabel={ROLE_LABELS[role]}
      {...(pageTitle ? { pageTitle } : {})}
      {...(pageSubtitle ? { pageSubtitle } : {})}
      navItems={navItems}
      showOptionalMfaAction={role === 'PACIENTE' || role === 'AUTONOMO'}
    >
      {children}
    </RoleHomeShell>
  );
}
