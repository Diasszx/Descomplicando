import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { CalendarDays, FileBarChart2, Gamepad2, Home, Users } from 'lucide-react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RoleHomeShell, type RoleNavItem } from './role-home-shell';

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({
    firebaseUser: null,
    session: {
      user: {
        id: 'user-1',
        name: 'Dra. Ana',
        email: 'ana@tera.com',
        role: 'PROFISSIONAL',
        mfaEnabled: true,
      },
    },
    logout: vi.fn(),
  }),
}));

vi.mock('@/features/patients/context/clinical-context', () => ({
  useOptionalClinicalContext: () => null,
}));

const NAV_ITEMS: RoleNavItem[] = [
  { id: 'home', label: 'Painel Inicial', icon: Home, to: '/profissional' },
  { id: 'patients', label: 'Pacientes', icon: Users, to: '/pacientes' },
  { id: 'games', label: 'Jogos & Exercícios', icon: Gamepad2, to: '/jogos' },
  { id: 'calendar', label: 'Calendário', icon: CalendarDays, to: '/calendario' },
  { id: 'history', label: 'Relatórios / Dashboard', icon: FileBarChart2, to: '/jogos/historico' },
];

function ensureLocalStorage() {
  if (typeof window.localStorage?.clear === 'function') {
    window.localStorage.clear();
    return;
  }
  const store = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
    },
  });
}

describe('RoleHomeShell', () => {
  beforeEach(() => {
    ensureLocalStorage();
  });

  afterEach(() => {
    cleanup();
  });

  it('exibe sempre "Tera" ao lado da logo na tela inicial', () => {
    render(
      <MemoryRouter initialEntries={['/profissional']}>
        <RoleHomeShell
          pageTitle="Painel do Fonoaudiólogo"
          pageSubtitle="Subtítulo oculto"
          navItems={NAV_ITEMS}
        >
          <div>Conteúdo inicial</div>
        </RoleHomeShell>
      </MemoryRouter>,
    );

    const header = screen.getByRole('banner');
    expect(within(header).getByText('Tera')).toBeInTheDocument();
    expect(within(header).queryByText('Painel do Fonoaudiólogo')).not.toBeInTheDocument();

    const main = screen.getByRole('main');
    expect(within(main).queryByText('Painel do Fonoaudiólogo')).not.toBeInTheDocument();
    expect(within(main).queryByText('Subtítulo oculto')).not.toBeInTheDocument();
  });

  it('substitui "Tera" pelo nome da sessão na topbar e oculta título e subtítulo no corpo da página', () => {
    const cases = [
      { route: '/pacientes', expectedLabel: 'Pacientes' },
      { route: '/jogos', expectedLabel: 'Jogos & Exercícios' },
      { route: '/calendario', expectedLabel: 'Calendário' },
      { route: '/jogos/historico', expectedLabel: 'Relatórios / Dashboard' },
    ];

    for (const { route, expectedLabel } of cases) {
      const { unmount } = render(
        <MemoryRouter initialEntries={[route]}>
          <RoleHomeShell
            pageTitle="Título antigo"
            pageSubtitle="Subtítulo antigo"
            navItems={NAV_ITEMS}
          >
            <div>Corpo da sessão</div>
          </RoleHomeShell>
        </MemoryRouter>,
      );

      const header = screen.getByRole('banner');
      expect(within(header).getByText(expectedLabel)).toBeInTheDocument();
      expect(within(header).queryByText('Tera')).not.toBeInTheDocument();

      const main = screen.getByRole('main');
      expect(within(main).queryByText('Título antigo')).not.toBeInTheDocument();
      expect(within(main).queryByText('Subtítulo antigo')).not.toBeInTheDocument();
      unmount();
    }
  });
});
