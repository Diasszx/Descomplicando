import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameSessionSummary, VoiceTmfSessionSummary } from '@fono/shared';
import { CalendarPage } from './calendar-page';

const mockSelectPatient = vi.fn();
const mockClearPatient = vi.fn();

const mockState = {
  role: 'PACIENTE' as 'PROFISSIONAL' | 'AUTONOMO' | 'PACIENTE',
  selectedPatient: null as { id: string; name: string; ageGroup: string } | null,
  patients: [
    {
      id: 'pat-1',
      name: 'Lucas Silva',
      birthDate: '2018-05-10',
      ageGroup: 'Escolar (6-9)',
    },
  ],
  gameSessions: [] as GameSessionSummary[],
  tmfSessions: [] as VoiceTmfSessionSummary[],
};

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => ({
    session: {
      user: {
        id: 'user-1',
        name: 'Lucas Silva',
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

vi.mock('@/features/games/hooks/use-game-history', () => ({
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

vi.mock('@/features/games/components/games-app-shell', () => ({
  GamesAppShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

function renderCalendar() {
  return render(
    <MemoryRouter>
      <CalendarPage />
    </MemoryRouter>,
  );
}

describe('CalendarPage', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 28, 12, 0, 0));
    mockState.role = 'PACIENTE';
    mockState.selectedPatient = null;
    mockSelectPatient.mockReset();
    mockClearPatient.mockReset();

    mockState.gameSessions = [
      {
        id: 'sess-1',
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
        startedAt: new Date(2026, 11, 28, 10, 30, 0).toISOString(),
        endedAt: new Date(2026, 11, 28, 10, 35, 0).toISOString(),
        correctCount: 9,
        errorCount: 1,
        totalAttempts: 10,
        durationSeconds: 300,
        accuracyPercentage: 90,
      },
      {
        id: 'sess-2',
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
        startedAt: new Date(2026, 11, 27, 9, 15, 0).toISOString(),
        endedAt: new Date(2026, 11, 27, 9, 20, 0).toISOString(),
        correctCount: 7,
        errorCount: 3,
        totalAttempts: 10,
        durationSeconds: 300,
        accuracyPercentage: 70,
      },
    ];

    mockState.tmfSessions = [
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
        startedAt: new Date(2026, 11, 28, 11, 0, 0).toISOString(),
        endedAt: new Date(2026, 11, 28, 11, 2, 0).toISOString(),
        averageDurationMs: 10500,
        minRecordedMs: 9000,
        maxRecordedMs: 12000,
        belowMinCount: 0,
        withinRangeCount: 3,
        aboveMaxCount: 0,
        attemptsCount: 3,
      },
    ];
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('exibe KPIs de engajamento, jogos dentro do calendário e detalhes do dia selecionado para PACIENTE', () => {
    renderCalendar();

    const kpiSection = screen.getByRole('region', { name: 'Indicadores de engajamento' });
    expect(within(kpiSection).getByText('Dias ativos no mês')).toBeInTheDocument();
    expect(within(kpiSection).getByText('Sequência atual')).toBeInTheDocument();
    expect(within(kpiSection).getByText('80%')).toBeInTheDocument();

    const calendarGrid = screen.getByRole('region', { name: 'Calendário mensal de uso' });
    expect(within(calendarGrid).getAllByText('Associação Som-Imagem').length).toBeGreaterThanOrEqual(1);
    expect(within(calendarGrid).getByText('TMF')).toBeInTheDocument();

    const dayPanel = screen.getByRole('region', { name: 'Atividades do dia selecionado' });
    expect(within(dayPanel).getByText('Associação Som-Imagem')).toBeInTheDocument();
    expect(within(dayPanel).getByText('Tempo Máximo de Fonação (TMF)')).toBeInTheDocument();
  });

  it('permite navegar para o mês anterior e voltar para hoje', () => {
    renderCalendar();

    expect(screen.getByRole('heading', { name: 'Dezembro de 2026' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Mês anterior' }));
    expect(screen.getByRole('heading', { name: 'Novembro de 2026' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Hoje' }));
    expect(screen.getByRole('heading', { name: 'Dezembro de 2026' })).toBeInTheDocument();
  });

  it('pede para selecionar um paciente quando PROFISSIONAL ainda não escolheu nenhum', () => {
    mockState.role = 'PROFISSIONAL';
    mockState.selectedPatient = null;

    renderCalendar();

    expect(
      screen.getByRole('heading', { name: 'Escolha um paciente para abrir o calendário' }),
    ).toBeInTheDocument();

    const select = screen.getByLabelText('Selecionar paciente');
    fireEvent.change(select, { target: { value: 'pat-1' } });

    expect(mockSelectPatient).toHaveBeenCalledWith({
      id: 'pat-1',
      name: 'Lucas Silva',
      ageGroup: 'Escolar (6-9)',
      birthDate: '2018-05-10',
    });
  });
});
