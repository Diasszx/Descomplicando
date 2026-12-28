import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthSessionResponse } from '@fono/shared';
import type { AuthContextValue } from '@/features/auth/hooks/use-auth';
import { AppTopbar } from './app-topbar';

const mockUseAuth = vi.fn<() => AuthContextValue>();
const mockClearPatient = vi.fn();
const mockUseOptionalClinicalContext = vi.fn();

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('@/features/patients/context/clinical-context', () => ({
  useOptionalClinicalContext: () => mockUseOptionalClinicalContext(),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  },
}));

function buildSession(): AuthSessionResponse {
  return {
    user: {
      id: '550e8400-e29b-41d4-a716-446655440099',
      name: 'Brenda Oliveira',
      email: 'brenda@fono.com',
      emailVerified: true,
      role: 'AUTONOMO',
      status: 'ACTIVE',
      mustChangePassword: false,
      mfaRequired: false,
      mfaEnabled: true,
      lastLoginAt: new Date().toISOString(),
    },
    nextStep: 'READY',
    mfaVerifiedForCurrentLogin: true,
  };
}

function buildAuthValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    firebaseUser: null,
    session: buildSession(),
    isBootstrapping: false,
    isAuthenticated: true,
    sessionError: null,
    signIn: vi.fn(),
    signInWithGoogle: vi.fn(),
    registerAutonomous: vi.fn(),
    requestPasswordReset: vi.fn(),
    completeForcedPasswordChange: vi.fn(),
    resendEmailVerification: vi.fn(),
    refreshVerificationStatus: vi.fn(),
    retrySessionSync: vi.fn(),
    logout: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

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

describe('AppTopbar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ensureLocalStorage();
    mockUseAuth.mockReturnValue(buildAuthValue());
    mockUseOptionalClinicalContext.mockReturnValue(null);
  });

  afterEach(() => {
    cleanup();
  });

  it('renderiza a logo Tera sem tagline e sem texto institucional por padrão', () => {
    render(
      <MemoryRouter>
        <AppTopbar />
      </MemoryRouter>,
    );

    expect(screen.getByText('Tera')).toBeInTheDocument();
    expect(screen.queryByText('terapia • vínculo • cuidado')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Plataforma Multidisciplinar • Atendimento Integrado'),
    ).not.toBeInTheDocument();
    expect(document.querySelector('img[src="/images/logo-tera.png"]')).toBeInTheDocument();
    expect(screen.queryByText(/Bem-vindo\(a\),/i)).not.toBeInTheDocument();
    expect(screen.getByText('Brenda')).toBeInTheDocument();
  });

  it('substitui o texto Tera pelo nome da sessão quando title é informado', () => {
    render(
      <MemoryRouter>
        <AppTopbar title="Calendário" />
      </MemoryRouter>,
    );

    expect(screen.getByText('Calendário')).toBeInTheDocument();
    expect(screen.queryByText('Tera')).not.toBeInTheDocument();
    expect(document.querySelector('img[src="/images/logo-tera.png"]')).toBeInTheDocument();
  });

  it('alterna entre modo claro e escuro e adiciona classe dark no documentElement', () => {
    document.documentElement.classList.remove('dark');
    render(
      <MemoryRouter>
        <AppTopbar />
      </MemoryRouter>,
    );

    const toggle = screen.getByRole('switch', { name: 'Alternar modo claro e escuro' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('abre o menu ao clicar na foto de perfil exibindo as 3 opções', () => {
    render(
      <MemoryRouter>
        <AppTopbar />
      </MemoryRouter>,
    );

    const avatarButton = screen.getByRole('button', { name: 'Menu do perfil do usuário' });
    fireEvent.click(avatarButton);

    expect(screen.getByRole('menuitem', { name: /Editar dados do perfil/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Ver plano/i })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /Sair/i })).toBeInTheDocument();
  });

  it('abre o modal de edição de perfil e atualiza o nome exibido', async () => {
    render(
      <MemoryRouter>
        <AppTopbar />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Menu do perfil do usuário' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Editar dados do perfil/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    const nameInput = screen.getByLabelText('Nome completo');
    fireEvent.change(nameInput, { target: { value: 'Carla Mendes' } });
    fireEvent.click(screen.getByRole('button', { name: /Salvar alterações/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Carla')).toBeInTheDocument();
  });

  it('abre o modal de plano exibindo o status Ativo', () => {
    render(
      <MemoryRouter>
        <AppTopbar />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Menu do perfil do usuário' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Ver plano/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Plano Profissional Autônomo')).toBeInTheDocument();
    expect(screen.getByText('Ativo')).toBeInTheDocument();
  });

  it('chama logout("manual") ao clicar em Sair', async () => {
    const logoutMock = vi.fn().mockResolvedValue(undefined);
    mockUseAuth.mockReturnValue(buildAuthValue({ logout: logoutMock }));

    render(
      <MemoryRouter>
        <AppTopbar />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Menu do perfil do usuário' }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Sair/i }));

    await waitFor(() => {
      expect(logoutMock).toHaveBeenCalledWith('manual');
    });
  });

  it('exibe campo de busca, notifica alteração e limpa ao acionar o botão', () => {
    const onSearchChange = vi.fn();
    render(
      <MemoryRouter>
        <AppTopbar onSearchChange={onSearchChange} searchPlaceholder="Buscar paciente..." />
      </MemoryRouter>,
    );

    const input = screen.getByPlaceholderText('Buscar paciente...');
    expect(input).toBeInTheDocument();
    fireEvent.change(input, { target: { value: 'Lucas' } });
    expect(onSearchChange).toHaveBeenCalledWith('Lucas');

    fireEvent.click(screen.getByRole('button', { name: 'Limpar pesquisa' }));
    expect(onSearchChange).toHaveBeenLastCalledWith('');
  });

  it('exibe informativo discreto do paciente selecionado e permite desmarcar', () => {
    mockUseOptionalClinicalContext.mockReturnValue({
      selectedPatient: {
        id: '44444444-4444-4444-4444-444444444444',
        name: 'Lucas Gabriel',
        ageGroup: 'Escolar (6-9)',
      },
      selectPatient: vi.fn(),
      clearPatient: mockClearPatient,
    });

    render(
      <MemoryRouter>
        <AppTopbar />
      </MemoryRouter>,
    );

    expect(screen.getByText('Lucas Gabriel')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Desmarcar paciente selecionado' }));
    expect(mockClearPatient).toHaveBeenCalledTimes(1);
  });
});
