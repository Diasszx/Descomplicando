import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ActivePatientBanner } from './active-patient-banner';
import { ClinicalContextProvider, useClinicalContext } from '../context/clinical-context';

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({
    session: {
      user: {
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Dra. Marina',
        email: 'fono@fonogames.local',
        role: 'PROFISSIONAL',
      },
    },
  }),
}));

vi.mock('../hooks/use-clinical-patients', () => ({
  useClinicalPatients: () => ({
    isLoading: false,
    data: {
      items: [
        {
          id: '44444444-4444-4444-4444-444444444444',
          name: 'Lucas Demo',
          ageGroup: 'Infantil I',
          activePlanStatus: 'ACTIVE',
        },
      ],
    },
  }),
}));

function TestHarness({ locked }: { locked: boolean }) {
  const { selectPatient } = useClinicalContext();
  return (
    <div>
      <button
        type="button"
        onClick={() =>
          selectPatient({
            id: '44444444-4444-4444-4444-444444444444',
            name: 'Lucas Demo',
            ageGroup: 'Infantil I',
          })
        }
      >
        Selecionar Lucas
      </button>
      <ActivePatientBanner locked={locked} showSelectorWhenEmpty />
    </div>
  );
}

describe('ActivePatientBanner', () => {
  it('deve exibir banner fixo com nome do paciente selecionado e bloquear troca quando locked=true', () => {
    const queryClient = new QueryClient();
    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <ClinicalContextProvider>
          <TestHarness locked={false} />
        </ClinicalContextProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText(/Modo Teste Profissional/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Selecionar Lucas' }));
    expect(screen.getByText(/Atendendo: Lucas Demo/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Encerrar atendimento de Lucas Demo/i })).toBeTruthy();

    rerender(
      <QueryClientProvider client={queryClient}>
        <ClinicalContextProvider>
          <TestHarness locked={true} />
        </ClinicalContextProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText(/Contexto bloqueado durante a partida/i)).toBeTruthy();
  });
});
