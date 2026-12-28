import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  GameCatalogItem,
  GameSessionSummary,
  PatientSummary,
  VoiceTmfSessionSummary,
} from '@fono/shared';
import { GameHistoryPage } from './game-history-page';

const mockNavigate = vi.fn();
const mockSelectPatient = vi.fn();

const mockState = {
  role: 'PROFISSIONAL' as 'PROFISSIONAL' | 'AUTONOMO' | 'PACIENTE',
  selectedPatient: null as { id: string; name: string; ageGroup: string } | null,
  patients: [
    {
      id: 'pat-1',
      name: 'Lucas Silva',
      email: 'lucas@paciente.test',
      birthDate: '2018-05-10',
      ageGroup: 'Escolar (6-9)',
      lastLoginAt: '2026-12-27T12:00:00.000Z',
      activePlanStatus: 'ACTIVE',
      releasedGames: [
        {
          id: 'game-1',
          slug: 'associacao-som-imagem',
          name: 'Associação Som-Imagem',
          levelsCount: 3,
        },
      ],
      weeklyGoal: null,
    },
    {
      id: 'pat-2',
      name: 'Maria Souza',
      email: 'maria@paciente.test',
      birthDate: '2017-03-22',
      ageGroup: 'Escolar (6-9)',
      lastLoginAt: null,
      activePlanStatus: 'ACTIVE',
      releasedGames: [],
      weeklyGoal: null,
    },
  ] as unknown as PatientSummary[],
  games: [
    {
      id: 'game-1',
      slug: 'associacao-som-imagem',
      name: 'Associação Som-Imagem',
      description: 'Ouça e escolha.',
      categoryLabel: 'Fonoaudiologia',
      mechanicType: 'ASSOCIACAO',
      theme: 'EMERALD',
      coverImagePath: null,
      runtimeType: 'INTERNAL',
      levelsCount: 3,
    },
  ] as GameCatalogItem[],
  gameSessions: [
    {
      id: 'gs-1',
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
      startedAt: '2026-12-20T12:00:00.000Z',
      endedAt: '2026-12-20T12:05:00.000Z',
      correctCount: 7,
      errorCount: 3,
      totalAttempts: 10,
      durationSeconds: 300,
      accuracyPercentage: 70,
    },
    {
      id: 'gs-2',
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
      startedAt: '2026-12-26T12:00:00.000Z',
      endedAt: '2026-12-26T12:05:00.000Z',
      correctCount: 9,
      errorCount: 1,
      totalAttempts: 10,
      durationSeconds: 300,
      accuracyPercentage: 90,
    },
  ] as GameSessionSummary[],
  tmfSessions: [
    {
      id: 'tmf-1',
      prescriptionId: null,
      patientId: 'pat-1',
      patientName: 'Lucas Silva',
      origin: 'CLINICA_PRESENCIAL',
      status: 'COMPLETED',
      targetPhoneme: 'A',
      repetitions: 3,
      minDurationSeconds: 8,
      maxDurationSeconds: 15,
      intervalSeconds: 5,
      startedAt: '2026-12-22T14:00:00.000Z',
      endedAt: '2026-12-22T14:03:00.000Z',
      averageDurationMs: 11200,
      minRecordedMs: 10000,
      maxRecordedMs: 12500,
      belowMinCount: 0,
      withinRangeCount: 3,
      aboveMaxCount: 0,
      attemptsCount: 3,
    },
  ] as VoiceTmfSessionSummary[],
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
        id: 'prof-1',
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
    clearPatient: vi.fn(),
  }),
}));

vi.mock('@/features/patients/hooks/use-patients', () => ({
  usePatients: (enabled: boolean) => ({
    data: enabled ? { items: mockState.patients } : undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock('../hooks/use-games-catalog', () => ({
  useGamesCatalog: () => ({
    data: { items: mockState.games },
    isLoading: false,
    isError: false,
  }),
}));

vi.mock('../hooks/use-game-history', () => ({
  useGameHistory: (patientId?: string) => ({
    data: {
      items: patientId === 'pat-2' ? [] : mockState.gameSessions,
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useGameSessionDetail: () => ({
    data: null,
    isLoading: false,
    isError: false,
  }),
}));

vi.mock('@/features/voice-tmf/hooks/use-voice-tmf', () => ({
  useVoiceTmfHistory: (patientId?: string) => ({
    data: {
      items: patientId === 'pat-2' ? [] : mockState.tmfSessions,
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useVoiceTmfSessionDetail: () => ({
    data: null,
    isLoading: false,
    isError: false,
  }),
}));

vi.mock('../components/games-app-shell', () => ({
  GamesAppShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

function renderReports() {
  return render(
    <MemoryRouter>
      <GameHistoryPage />
    </MemoryRouter>,
  );
}

describe('GameHistoryPage (Relatórios & Dashboard)', () => {
  beforeEach(() => {
    mockState.role = 'PROFISSIONAL';
    mockState.selectedPatient = null;
    mockNavigate.mockReset();
    mockSelectPatient.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('exibe filtros no topo e lista um paciente por linha com tags de jogos e botão Expandir', () => {
    renderReports();

    expect(screen.getByRole('region', { name: 'Filtros do relatório' })).toBeInTheDocument();

    const lucasRow = screen.getByRole('region', { name: 'Relatório de Lucas Silva' });
    expect(within(lucasRow).getByText('Associação Som-Imagem')).toBeInTheDocument();
    expect(within(lucasRow).getByText('TMF (Voz)')).toBeInTheDocument();
    expect(within(lucasRow).getByRole('button', { name: 'Expandir' })).toBeInTheDocument();

    const mariaRow = screen.getByRole('region', { name: 'Relatório de Maria Souza' });
    expect(within(mariaRow).getByText('Nenhum jogo liberado no plano')).toBeInTheDocument();
  });

  it('ao expandir um paciente, agrupa os resultados por jogo e exercício e exibe um gráfico para cada', () => {
    renderReports();

    const lucasRow = screen.getByRole('region', { name: 'Relatório de Lucas Silva' });
    fireEvent.click(within(lucasRow).getByRole('button', { name: 'Expandir' }));

    expect(
      within(lucasRow).getByRole('figure', {
        name: 'Gráfico de evolução: Evolução de acerto — Associação Som-Imagem',
      }),
    ).toBeInTheDocument();

    expect(
      within(lucasRow).getByRole('figure', {
        name: 'Gráfico de evolução: Evolução de sustentação vocal — Tempo Máximo de Fonação (TMF)',
      }),
    ).toBeInTheDocument();
  });

  it('filtra por tipo Exercícios dentro da linha expandida', () => {
    renderReports();

    const lucasRow = screen.getByRole('region', { name: 'Relatório de Lucas Silva' });
    fireEvent.click(within(lucasRow).getByRole('button', { name: 'Expandir' }));

    const typeGroup = screen.getByRole('group', { name: 'Filtrar por tipo de atividade' });
    fireEvent.click(within(typeGroup).getByRole('button', { name: 'Exercícios' }));

    expect(
      within(lucasRow).queryByRole('figure', {
        name: 'Gráfico de evolução: Evolução de acerto — Associação Som-Imagem',
      }),
    ).not.toBeInTheDocument();

    expect(
      within(lucasRow).getByRole('figure', {
        name: 'Gráfico de evolução: Evolução de sustentação vocal — Tempo Máximo de Fonação (TMF)',
      }),
    ).toBeInTheDocument();
  });
});
