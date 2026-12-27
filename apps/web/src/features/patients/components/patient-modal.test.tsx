import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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

const MOCK_REAL_GAME = {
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
};

function fillStepOne(name = 'Pedro Henrique', birthDate = '2019-05-15') {
  fireEvent.change(screen.getByLabelText(/Nome Completo/i), {
    target: { value: name },
  });
  fireEvent.change(screen.getByLabelText(/Data de Nascimento/i), {
    target: { value: birthDate },
  });
}

function fillStepTwo(email: string, password = 'Fono@1234') {
  fireEvent.change(screen.getByLabelText(/E-mail de Acesso/i), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText(/Senha Temporária/i), {
    target: { value: password },
  });
}

describe('PatientModal (wizard em etapas)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useCreatePatientMock.mockReturnValue({
      mutateAsync: mutateAsyncMock,
      isPending: false,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('exibe a lateral de etapas na etapa 1 e bloqueia avançar sem preencher campos obrigatórios', async () => {
    useGamesCatalogMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [MOCK_REAL_GAME] },
      refetch: vi.fn(),
    });

    render(<PatientModal isOpen onClose={vi.fn()} />);

    const stepper = screen.getByRole('list', { name: 'Etapas do cadastro' });
    expect(within(stepper).getByRole('button', { name: 'Etapa 1: Dados Pessoais' })).toHaveAttribute(
      'aria-current',
      'step',
    );

    fireEvent.click(screen.getByRole('button', { name: /Próximo/i }));

    await waitFor(() => {
      expect(within(stepper).getByRole('button', { name: 'Etapa 1: Dados Pessoais' })).toHaveAttribute(
        'aria-current',
        'step',
      );
      expect(screen.queryByLabelText(/E-mail de Acesso/i)).toBeNull();
    });
  });

  it('exibe exclusivamente os jogos reais retornados pelo catálogo na etapa 3 e nenhum jogo fictício', async () => {
    useGamesCatalogMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [MOCK_REAL_GAME] },
      refetch: vi.fn(),
    });

    render(<PatientModal isOpen onClose={vi.fn()} />);

    fillStepOne();
    fireEvent.click(screen.getByRole('button', { name: /Próximo/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/E-mail de Acesso/i)).toBeTruthy();
    });

    fillStepTwo('pedro.henrique@paciente.fonogames.com');
    fireEvent.click(screen.getByRole('button', { name: /Próximo/i }));

    await waitFor(() => {
      expect(screen.getByText('Associação Som-Imagem')).toBeTruthy();
    });
    expect(screen.queryByText('Detetive das Sílabas')).toBeNull();
    expect(screen.queryByText('Memória dos Animais & Rimas')).toBeNull();
  });

  it('exibe estado vazio e desabilita avançar na etapa 3 quando não há jogos ativos no catálogo', async () => {
    useGamesCatalogMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [] },
      refetch: vi.fn(),
    });

    render(<PatientModal isOpen onClose={vi.fn()} />);

    fillStepOne();
    fireEvent.click(screen.getByRole('button', { name: /Próximo/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/E-mail de Acesso/i)).toBeTruthy();
    });

    fillStepTwo('pedro.henrique@paciente.fonogames.com');
    fireEvent.click(screen.getByRole('button', { name: /Próximo/i }));

    await waitFor(() => {
      expect(screen.getByText(/Nenhum jogo ativo disponível no catálogo/i)).toBeTruthy();
    });
    const nextButton = screen.getByRole('button', { name: /Próximo/i }) as HTMLButtonElement;
    expect(nextButton.disabled).toBe(true);
  });

  it('percorre as 5 etapas, exibe o resumo e envia payload completo com weeklyGoal para useCreatePatient', async () => {
    const onClose = vi.fn();
    const onCreated = vi.fn();

    useGamesCatalogMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [MOCK_REAL_GAME] },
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

    // Etapa 1
    fillStepOne('Lucas Silva', '2019-05-15');
    fireEvent.click(screen.getByRole('button', { name: /Próximo/i }));

    // Etapa 2
    await waitFor(() => {
      expect(screen.getByLabelText(/E-mail de Acesso/i)).toBeTruthy();
    });
    fillStepTwo('lucas@paciente.fonogames.com', 'Fono@1234');
    fireEvent.click(screen.getByRole('button', { name: /Próximo/i }));

    // Etapa 3
    await waitFor(() => {
      expect(screen.getByRole('checkbox', { name: /Associação Som-Imagem/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('checkbox', { name: /Associação Som-Imagem/i }));
    fireEvent.click(screen.getByRole('button', { name: /Próximo/i }));

    // Etapa 4
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Segunda-feira' })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Segunda-feira' }));
    fireEvent.click(screen.getByRole('button', { name: 'Quarta-feira' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sexta-feira' }));
    expect(screen.getByText('Meta: 3x por semana')).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Horário do lembrete/i), {
      target: { value: '19:30' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Próximo/i }));

    // Etapa 5 (Resumo)
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Resumo' })).toBeTruthy();
    });
    expect(screen.getByText('Lucas Silva')).toBeTruthy();
    expect(screen.getByText('lucas@paciente.fonogames.com')).toBeTruthy();
    expect(screen.getByText('Associação Som-Imagem')).toBeTruthy();
    expect(screen.getByText(/3x por semana/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Salvar Paciente/i }));

    await waitFor(() => {
      expect(mutateAsyncMock).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Lucas Silva',
          birthDate: '2019-05-15',
          ageGroup: 'Escolar (6-9)',
          email: 'lucas@paciente.fonogames.com',
          activationMethod: 'TEMPORARY_PASSWORD',
          temporaryPassword: 'Fono@1234',
          gameIds: [REAL_GAME_ID],
          weeklyGoal: {
            daysOfWeek: [1, 3, 5],
            reminderTime: '19:30',
          },
        }),
      );
    });

    expect(onCreated).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('permite voltar etapas preservando os dados preenchidos', async () => {
    useGamesCatalogMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [MOCK_REAL_GAME] },
      refetch: vi.fn(),
    });

    render(<PatientModal isOpen onClose={vi.fn()} />);

    fillStepOne('Ana Clara', '2018-04-10');
    fireEvent.click(screen.getByRole('button', { name: /Próximo/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/E-mail de Acesso/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Voltar/i }));

    await waitFor(() => {
      expect((screen.getByLabelText(/Nome Completo/i) as HTMLInputElement).value).toBe('Ana Clara');
    });
  });
});
