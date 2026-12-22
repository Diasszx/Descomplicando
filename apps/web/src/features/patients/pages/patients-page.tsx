import { Gamepad2, History, Home, Users } from 'lucide-react';
import { RoleHomeShell } from '@/features/auth/components/role-home-shell';
import { PatientsView } from '../components/patients-view';

export function PatientsPage() {
  return (
    <RoleHomeShell
      roleLabel="Área Clínica"
      navItems={[
        { id: 'overview', label: 'Visão Geral', icon: Home, to: '/profissional' },
        { id: 'patients', label: 'Meus Pacientes', icon: Users, to: '/pacientes' },
        { id: 'games', label: 'Jogos', icon: Gamepad2, to: '/jogos' },
        { id: 'history', label: 'Histórico', icon: History, to: '/jogos/historico' },
      ]}
    >
      <PatientsView />
    </RoleHomeShell>
  );
}
