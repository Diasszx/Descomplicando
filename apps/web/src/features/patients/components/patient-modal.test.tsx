import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PatientModal } from './patient-modal';

const REAL_GAME_ID = '550e8400-e29b-41d4-a716-446655440000';

const useGamesCatalogMock = vi.fn();
const mutateAsyncMock = vi.fn();
const useCreatePatientMock = vi.fn();

vi.mock('@/features/games/hooks/use-games-catalog', () => ({
  useGamesCatalog: () => useGamesCatalogMock(),
}));

vi.mock('../hooks/use-create-patient', () => ({
  useCreatePatient: () => useCreatePatientMock(),
}));

vi.mock('../hooks/use-update-patient', () => ({
  useUpdatePatient: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
}));

describe('PatientModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useCreatePatientMock.mockReturnValue({
      mutateAsync: mutateAsyncMock,
      isPending: false,
    });
  });

  it('exibe exclusivamente os jogos reais retornados pelo catálogo e nenhum jogo fictício', () => {
    useGamesCatalogMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: REAL_GAME_ID,
            slug: 'associacao-som-imagem',
            name: 'Associação Som-Imagem',
            description: 'Ouça o som e escolha a imagem correspondente.',
            categoryLabel: 'Discriminação Auditiva',
            theme: 'EMERALD',
            coverImagePath: null,
            mechanicType: 'ASSOCIACAO',
            runtimeType: 'INTERNAL',
            levelsCount: 3,
          },
        ],
      },
      refetch: vi.fn(),
    });

    render(<PatientModal isOpen onClose={vi.fn()} />);

    expect(screen.getByText('Associação Som-Imagem')).toBeTruthy();
    expect(screen.queryByText('Detetive das Sílabas')).toBeNull();
    expect(screen.queryByText('Memória dos Animais & Rimas')).toBeNull();
  });

  it('exibe estado vazio e desabilita envio quando não há jogos ativos no catálogo', () => {
    useGamesCatalogMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [] },
      refetch: vi.fn(),
    });

    render(<PatientModal isOpen onClose={vi.fn()} />);

    expect(screen.getByText(/Nenhum jogo ativo disponível no catálogo/i)).toBeTruthy();
    const saveButton = screen.getByRole('button', { name: /Salvar Paciente/i }) as HTMLButtonElement;
    expect(saveButton.disabled).toBe(true);
  });

  it('envia dados validados e UUID real do jogo selecionado para useCreatePatient', async () => {
    const onClose = vi.fn();
    const onCreated = vi.fn();

    useGamesCatalogMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: REAL_GAME_ID,
            slug: 'associacao-som-imagem',
            name: 'Associação Som-Imagem',
            description: 'Ouça o som e escolha a imagem correspondente.',
            categoryLabel: 'Discriminação Auditiva',
            theme: 'EMERALD',
            coverImagePath: null,
            mechanicType: 'ASSOCIACAO',
            runtimeType: 'INTERNAL',
            levelsCount: 3,
          },
        ],
      },
      refetch: vi.fn(),
    });

    mutateAsyncMock.mockResolvedValue({
      patient: {
        id: '44444444-4444-4444-8444-444444444444',
        userId: '33333333-3333-4333-8333-333333333333',
        name: 'Pedro Henrique',
        email: 'pedro.henrique@paciente.fonogames.com',
        birthDate: '2019-05-15',
        ageGroup: 'Escolar (6-9)',
        activePlanId: '66666666-6666-4666-8666-666666666666',
        activePlanStatus: 'ACTIVE',
        lastLoginAt: null,
        createdAt: '2026-12-22T14:00:00.000Z',
        releasedGames: [
          {
            id: REAL_GAME_ID,
            slug: 'associacao-som-imagem',
            name: 'Associação Som-Imagem',
            categoryLabel: 'Discriminação Auditiva',
            mechanicType: 'ASSOCIACAO',
            levelsCount: 3,
          },
        ],
      },
    });

    render(<PatientModal isOpen onClose={onClose} onCreated={onCreated} />);

    fireEvent.change(screen.getByLabelText(/Nome Completo/i), {
      target: { value: 'Pedro Henrique' },
    });
    fireEvent.change(screen.getByLabelText(/Data de Nascimento/i), {
      target: { value: '2019-05-15' },
    });
    fireEvent.change(screen.getByLabelText(/E-mail de Acesso/i), {
      target: { value: 'pedro.henrique@paciente.fonogames.com' },
    });
    fireEvent.change(screen.getByLabelText(/Senha Temporária/i), {
      target: { value: 'Fono@1234' },
    });

    fireEvent.click(screen.getByRole('checkbox', { name: /Associação Som-Imagem/i }));
    fireEvent.click(screen.getByRole('button', { name: /Salvar Paciente/i }));

    await waitFor(() => {
      expect(mutateAsyncMock).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Pedro Henrique',
          birthDate: '2019-05-15',
          ageGroup: 'Escolar (6-9)',
          email: 'pedro.henrique@paciente.fonogames.com',
          temporaryPassword: 'Fono@1234',
          gameIds: [REAL_GAME_ID],
          weeklyGoal: {
            daysOfWeek: [],
            reminderTime: null,
          },
        }),
      );
    });

    expect(onCreated).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('permite selecionar dias da semana (3x) e horário e envia weeklyGoal no cadastro', async () => {
    const onClose = vi.fn();
    useGamesCatalogMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            id: REAL_GAME_ID,
            slug: 'associacao-som-imagem',
            name: 'Associação Som-Imagem',
            description: 'Ouça o som e escolha a imagem correspondente.',
            categoryLabel: 'Discriminação Auditiva',
            theme: 'EMERALD',
            coverImagePath: null,
            mechanicType: 'ASSOCIACAO',
            runtimeType: 'INTERNAL',
            levelsCount: 3,
          },
        ],
      },
      refetch: vi.fn(),
    });

    mutateAsyncMock.mockResolvedValue({
      patient: {
        id: '44444444-4444-4444-8444-444444444444',
        userId: '33333333-3333-4333-8333-333333333333',
        name: 'Lucas Silva',
        email: 'lucas@paciente.fonogames.com',
        birthDate: '2019-05-15',
        ageGroup: 'Escolar (6-9)',
        activePlanId: '66666666-6666-4666-8666-666666666666',
        activePlanStatus: 'ACTIVE',
        lastLoginAt: null,
        createdAt: '2026-12-22T14:00:00.000Z',
        releasedGames: [],
      },
    });

    render(<PatientModal isOpen onClose={onClose} />);

    fireEvent.change(screen.getByLabelText(/Nome Completo/i), {
      target: { value: 'Lucas Silva' },
    });
    fireEvent.change(screen.getByLabelText(/Data de Nascimento/i), {
      target: { value: '2019-05-15' },
    });
    fireEvent.change(screen.getByLabelText(/E-mail de Acesso/i), {
      target: { value: 'lucas@paciente.fonogames.com' },
    });
    fireEvent.change(screen.getByLabelText(/Senha Temporária/i), {
      target: { value: 'Fono@1234' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: /Associação Som-Imagem/i }));

    fireEvent.click(screen.getByRole('button', { name: 'Segunda-feira' }));
    fireEvent.click(screen.getByRole('button', { name: 'Quarta-feira' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sexta-feira' }));

    expect(screen.getByText('Meta: 3x por semana')).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Horário do lembrete/i), {
      target: { value: '19:30' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Salvar Paciente/i }));

    await waitFor(() => {
      expect(mutateAsyncMock).toHaveBeenCalledWith(
        expect.objectContaining({
          weeklyGoal: {
            daysOfWeek: [1, 3, 5],
            reminderTime: '19:30',
          },
        }),
      );
    });
  });
});
