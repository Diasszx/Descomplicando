import { CalendarDays, FileBarChart2, Gamepad2, Home, Users } from 'lucide-react';
import { ROLE_HOME_ROUTES } from '@fono/shared';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { RoleHomeShell } from '@/features/auth/components/role-home-shell';
import { usePatients } from '../hooks/use-patients';
import { PatientsView } from '../components/patients-view';

export function PatientsPage() {
  const { session } = useAuth();
  const homeRoute = session ? ROLE_HOME_ROUTES[session.user.role] : '/profissional';
  const patientsQuery = usePatients(true);
  const patientsCount = patientsQuery.data?.items.length;

  return (
    <RoleHomeShell
      navItems={[
        { id: 'overview', label: 'Painel Inicial', icon: Home, to: homeRoute },
        {
          id: 'patients',
          label: 'Pacientes',
          icon: Users,
          to: '/pacientes',
          ...(typeof patientsCount === 'number' ? { badge: patientsCount } : {}),
        },
        { id: 'games', label: 'Jogos & Exercícios', icon: Gamepad2, to: '/jogos' },
        { id: 'calendar', label: 'Calendário', icon: CalendarDays, to: '/calendario' },
        {
          id: 'history',
          label: 'Relatórios / Dashboard',
          icon: FileBarChart2,
          to: '/jogos/historico',
        },
      ]}
    >
      <PatientsView />
    </RoleHomeShell>
  );
}
