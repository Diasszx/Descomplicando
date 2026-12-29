import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameCatalogItem } from '@fono/shared';
import { GamesCatalogPage } from './games-catalog-page';

const mockNavigate = vi.fn();
const mockSelectPatient = vi.fn();
const mockClearPatient = vi.fn();

const mockState = {
  role: 'PROFISSIONAL' as 'PROFISSIONAL' | 'AUTONOMO' | 'PACIENTE',
  selectedPatient: null as { id: string; name: string; ageGroup: string } | null,
  patients: [
    {
      id: 'pat-1',
      name: 'Lucas Silva',
      birthDate: '2018-05-10',
      ageGroup: 'Infantil (6-10)',
    },
    {
      id: 'pat-2',
      name: 'Maria Souza',
      birthDate: '1995-03-22',
      ageGroup: 'Adulto',
    },
  ],
  gameSessions: [] as Array<Record<string, unknown>>,
  tmfSessions: [] as Array<Record<string, unknown>>,
  games: [
    {
      id: 'game-1',
      slug: 'associacao-som-imagem',
      name: 'Associação Som-Imagem',
      description: 'Ouça o estímulo e escolha a imagem correspondente.',
      categoryLabel: 'Fonoaudiologia',
      mechanicType: 'ASSOCIACAO',
      theme: 'EMERALD',
      coverImagePath: null,
      runtimeType: 'INTERNAL',
      levelsCount: 3,
    },
  ] as GameCatalogItem[],
};

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({
    session: {
      user: {
        id: 'user-1',
        name: 'Dra. Ana',
        role: mockState.role,
      },
    },
  }),
}));

vi.mock('@/features/patients/context/clinical-context', () => ({
  useClinicalContext: () => ({
    selectedPatient: mockState.selectedPatient,
    selectPatient: mockSelectPatient,
    clearPatient: mockClearPatient,
  }),
}));

vi.mock('@/features/patients/hooks/use-patients', () => ({
  usePatients: (enabled: boolean) => ({
    data: enabled ? { items: mockState.patients } : undefined,
    isLoading: false,
    isError: false,
  }),
}));

vi.mock('../hooks/use-games-catalog', () => ({
  useGamesCatalog: () => ({
    data: { items: mockState.games },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock('../hooks/use-game-history', () => ({
  useGameHistory: () => ({
    data: { items: mockState.gameSessions },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock('@/features/voice-tmf/hooks/use-voice-tmf', () => ({
  useVoiceTmfHistory: () => ({
    data: { items: mockState.tmfSessions },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock('../components/games-app-shell', () => ({
  GamesAppShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

function renderCatalog() {
  return render(
    <MemoryRouter>
      <GamesCatalogPage />
    </MemoryRouter>,
  );
}

describe('GamesCatalogPage', () => {
  beforeEach(() => {
    mockState.role = 'PROFISSIONAL';
    mockState.selectedPatient = null;
    mockState.gameSessions = [];
    mockState.tmfSessions = [];
    mockNavigate.mockReset();
    mockSelectPatient.mockReset();
    mockClearPatient.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('renderiza Associação Som-Imagem (Jogo) e Tempo Máximo de Fonação (Exercício) na mesma grade com tags de tipo e habilidades', () => {
    renderCatalog();

    const grid = screen.getByRole('region', {
      name: 'Lista de jogos e exercícios disponíveis',
    });

    const gameCard = within(grid).getByRole('button', {
      name: /Iniciar Associação Som-Imagem/i,
    });
    expect(within(gameCard).getByText('Jogo')).toBeInTheDocument();
    expect(within(gameCard).getByText('Discriminação Auditiva')).toBeInTheDocument();
    expect(within(gameCard).getByText('Compreensão Lexical')).toBeInTheDocument();
    expect(within(gameCard).getByText('Pares Mínimos')).toBeInTheDocument();

    const exerciseCard = within(grid).getByRole('button', {
      name: /Iniciar Tempo Máximo de Fonação \(TMF\)/i,
    });
    expect(within(exerciseCard).getByText('Exercício')).toBeInTheDocument();
    expect(within(exerciseCard).getByText('Tempo Máximo de Fonação')).toBeInTheDocument();
    expect(within(exerciseCard).getByText('Controle Respiratório')).toBeInTheDocument();
    expect(within(exerciseCard).getByText('Sustentação Vocal')).toBeInTheDocument();
    expect(within(exerciseCard).getByText('Avaliação vocal • Áudio')).toBeInTheDocument();
  });

  it('filtra por tipo entre Ambos, Jogos e Exercícios', () => {
    renderCatalog();

    const typeGroup = screen.getByRole('group', { name: 'Filtrar por tipo' });
    fireEvent.click(within(typeGroup).getByRole('button', { name: 'Jogos' }));

    expect(
      screen.getByRole('button', { name: /Iniciar Associação Som-Imagem/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Iniciar Tempo Máximo de Fonação/i }),
    ).not.toBeInTheDocument();

    fireEvent.click(within(typeGroup).getByRole('button', { name: 'Exercícios' }));

    expect(
      screen.queryByRole('button', { name: /Iniciar Associação Som-Imagem/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Iniciar Tempo Máximo de Fonação/i }),
    ).toBeInTheDocument();

    fireEvent.click(within(typeGroup).getByRole('button', { name: 'Ambos' }));
    expect(
      screen.getByRole('button', { name: /Iniciar Associação Som-Imagem/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Iniciar Tempo Máximo de Fonação/i }),
    ).toBeInTheDocument();
  });

  it('filtra pela habilidade desejada no select', () => {
    renderCatalog();

    const skillSelect = screen.getByLabelText('Habilidade desejada');
    fireEvent.change(skillSelect, { target: { value: 'Controle Respiratório' } });

    expect(
      screen.queryByRole('button', { name: /Iniciar Associação Som-Imagem/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Iniciar Tempo Máximo de Fonação/i }),
    ).toBeInTheDocument();

    fireEvent.change(skillSelect, { target: { value: 'Pares Mínimos' } });

    expect(
      screen.getByRole('button', { name: /Iniciar Associação Som-Imagem/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Iniciar Tempo Máximo de Fonação/i }),
    ).not.toBeInTheDocument();
  });

  it('pesquisa por nome e por habilidade ignorando acentos', () => {
    renderCatalog();

    const searchInput = screen.getByLabelText('Pesquisar por nome ou habilidade');

    fireEvent.change(searchInput, { target: { value: 'respiratorio' } });
    expect(
      screen.queryByRole('button', { name: /Iniciar Associação Som-Imagem/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Iniciar Tempo Máximo de Fonação/i }),
    ).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'auditiva' } });
    expect(
      screen.getByRole('button', { name: /Iniciar Associação Som-Imagem/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Iniciar Tempo Máximo de Fonação/i }),
    ).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'associacao' } });
    expect(
      screen.getByRole('button', { name: /Iniciar Associação Som-Imagem/i }),
    ).toBeInTheDocument();
  });

  it('permite selecionar e limpar paciente para PROFISSIONAL e oculta seletor para PACIENTE', () => {
    const { unmount } = renderCatalog();

    const patientSelect = screen.getByLabelText('Selecionar paciente');
    fireEvent.change(patientSelect, { target: { value: 'pat-1' } });
    expect(mockSelectPatient).toHaveBeenCalledWith({
      id: 'pat-1',
      name: 'Lucas Silva',
      ageGroup: 'Infantil (6-10)',
      birthDate: '2018-05-10',
    });

    fireEvent.change(patientSelect, { target: { value: '' } });
    expect(mockClearPatient).toHaveBeenCalledTimes(1);

    unmount();
    mockState.role = 'PACIENTE';
    renderCatalog();

    expect(screen.queryByLabelText('Selecionar paciente')).not.toBeInTheDocument();
  });

  it('não exibe o banner de jogos em destaque nem o aviso de atendimento presencial ativo', () => {
    mockState.selectedPatient = {
      id: 'pat-1',
      name: 'Lucas Silva',
      ageGroup: 'Infantil (6-10)',
    };
    renderCatalog();

    expect(screen.queryByRole('region', { name: 'Jogos em destaque' })).not.toBeInTheDocument();
    expect(screen.queryByText('Atendimento Presencial Ativo')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Selecionar paciente')).toHaveValue('pat-1');
  });

  it('exibe uma barra de progressão por nível com o percentual da última tentativa', () => {
    mockState.selectedPatient = {
      id: 'pat-1',
      name: 'Lucas Silva',
      ageGroup: 'Infantil (6-10)',
    };
    mockState.gameSessions = [
      {
        id: 'sess-1-old',
        gameId: 'game-1',
        gameName: 'Associação Som-Imagem',
        gameSlug: 'associacao-som-imagem',
        levelId: 'lvl-1',
        levelNumber: 1,
        levelTitle: 'Nível 1',
        patientId: 'pat-1',
        patientName: 'Lucas Silva',
        origin: 'CASA_REMOTO',
        status: 'COMPLETED',
        startedAt: '2026-12-18T14:00:00.000Z',
        endedAt: '2026-12-18T14:02:00.000Z',
        correctCount: 19,
        errorCount: 1,
        totalAttempts: 20,
        durationSeconds: 120,
        accuracyPercentage: 95,
      },
      {
        id: 'sess-1-latest',
        gameId: 'game-1',
        gameName: 'Associação Som-Imagem',
        gameSlug: 'associacao-som-imagem',
        levelId: 'lvl-1',
        levelNumber: 1,
        levelTitle: 'Nível 1',
        patientId: 'pat-1',
        patientName: 'Lucas Silva',
        origin: 'CASA_REMOTO',
        status: 'COMPLETED',
        startedAt: '2026-12-20T14:00:00.000Z',
        endedAt: '2026-12-20T14:02:00.000Z',
        correctCount: 7,
        errorCount: 3,
        totalAttempts: 10,
        durationSeconds: 120,
        accuracyPercentage: 70,
      },
      {
        id: 'sess-2',
        gameId: 'game-1',
        gameName: 'Associação Som-Imagem',
        gameSlug: 'associacao-som-imagem',
        levelId: 'lvl-2',
        levelNumber: 2,
        levelTitle: 'Nível 2',
        patientId: 'pat-1',
        patientName: 'Lucas Silva',
        origin: 'CASA_REMOTO',
        status: 'COMPLETED',
        startedAt: '2026-12-21T14:00:00.000Z',
        endedAt: '2026-12-21T14:02:00.000Z',
        correctCount: 9,
        errorCount: 1,
        totalAttempts: 10,
        durationSeconds: 120,
        accuracyPercentage: 90,
      },
    ];

    renderCatalog();

    const level1Bar = screen.getByRole('progressbar', {
      name: 'Evolução em Associação Som-Imagem — Nível 1: 70%',
    });
    expect(level1Bar).toHaveAttribute('aria-valuenow', '70');
    expect(screen.getByText('Nível 1')).toBeInTheDocument();
    expect(screen.getByText('70%')).toBeInTheDocument();

    const level2Bar = screen.getByRole('progressbar', {
      name: 'Evolução em Associação Som-Imagem — Nível 2: 90%',
    });
    expect(level2Bar).toHaveAttribute('aria-valuenow', '90');
    expect(screen.getByText('Nível 2')).toBeInTheDocument();
    expect(screen.getByText('90%')).toBeInTheDocument();

    const level3Bar = screen.getByRole('progressbar', {
      name: 'Evolução em Associação Som-Imagem — Nível 3: 0%',
    });
    expect(level3Bar).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByText('Nível 3')).toBeInTheDocument();
  });

  it('exibe estado vazio e restaura todos os itens ao clicar em Limpar filtros', () => {
    renderCatalog();

    const searchInput = screen.getByLabelText('Pesquisar por nome ou habilidade');
    fireEvent.change(searchInput, { target: { value: 'inexistente xyz' } });

    expect(
      screen.getByRole('heading', {
        name: 'Nenhuma atividade encontrada com os filtros atuais',
      }),
    ).toBeInTheDocument();

    const clearButtons = screen.getAllByRole('button', { name: 'Limpar filtros' });
    fireEvent.click(clearButtons[0]!);

    expect(
      screen.getByRole('button', { name: /Iniciar Associação Som-Imagem/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Iniciar Tempo Máximo de Fonação/i }),
    ).toBeInTheDocument();
  });
});
